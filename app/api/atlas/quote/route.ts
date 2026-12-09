import { cleanSymbols, isOwnerRequest, json } from "@/lib/atlas/server";
import type { Quotes } from "@/lib/atlas/types";

export const dynamic = "force-dynamic";

type FinnhubQuote = { c?: number; d?: number | null; dp?: number | null; pc?: number; t?: number };

/** Latest US quotes from Finnhub. Answers the ledger owner only. */
export async function GET(request: Request) {
  if (!(await isOwnerRequest(request))) return json({ error: "Not signed in as the ledger owner." }, 401);

  const key = process.env.FINNHUB_API_KEY;
  if (!key) return json({ configured: false, quotes: {} });

  const symbols = cleanSymbols(new URL(request.url).searchParams.get("symbols"));
  const quotes: Quotes = {};
  const failed: string[] = [];

  await Promise.all(
    symbols.map(async (symbol) => {
      try {
        const res = await fetch(
          `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}`,
          { headers: { "X-Finnhub-Token": key }, next: { revalidate: 30 } },
        );
        if (!res.ok) throw new Error(String(res.status));
        const q = (await res.json()) as FinnhubQuote;
        // Finnhub answers an unknown symbol with zeros rather than an error.
        if (!q.c || !q.pc) throw new Error("empty");
        quotes[symbol] = {
          price: q.c,
          prevClose: q.pc,
          change: q.d ?? q.c - q.pc,
          pct: (q.dp ?? ((q.c - q.pc) / q.pc) * 100) / 100,
          t: q.t ?? 0,
        };
      } catch {
        failed.push(symbol);
      }
    }),
  );

  return json({ configured: true, quotes, failed });
}
