import { cleanSymbols, isOwnerRequest, json } from "@/lib/atlas/server";
import type { NewsItem } from "@/lib/atlas/types";

export const dynamic = "force-dynamic";

type FinnhubNews = { headline?: string; source?: string; url?: string; datetime?: number; summary?: string };

/** Recent company headlines from Finnhub. Nothing is stored; links go to the publisher. */
export async function GET(request: Request) {
  if (!(await isOwnerRequest(request))) return json({ error: "Not signed in as the ledger owner." }, 401);

  const key = process.env.FINNHUB_API_KEY;
  if (!key) return json({ configured: false, items: [] });

  const [symbol] = cleanSymbols(new URL(request.url).searchParams.get("symbol"), 1);
  if (!symbol) return json({ error: "Missing or invalid symbol." }, 400);

  const to = new Date().toISOString().slice(0, 10);
  const from = new Date(Date.now() - 10 * 86_400_000).toISOString().slice(0, 10);

  try {
    const res = await fetch(
      `https://finnhub.io/api/v1/company-news?symbol=${encodeURIComponent(symbol)}&from=${from}&to=${to}`,
      { headers: { "X-Finnhub-Token": key }, next: { revalidate: 900 } },
    );
    if (!res.ok) return json({ configured: true, items: [], error: `Finnhub answered ${res.status}.` });
    const rows = (await res.json()) as FinnhubNews[];

    // The same press release gets re-run by many outlets: keep one copy per headline.
    const seen = new Set<string>();
    const items: NewsItem[] = [];
    for (const r of rows) {
      if (!r.headline || !r.url || !/^https?:\/\//.test(r.url)) continue;
      const fingerprint = r.headline.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 80);
      if (seen.has(fingerprint)) continue;
      seen.add(fingerprint);
      items.push({
        headline: r.headline,
        source: r.source ?? "",
        url: r.url,
        at: (r.datetime ?? 0) * 1000,
        summary: (r.summary ?? "").slice(0, 240),
      });
      if (items.length >= 15) break;
    }
    return json({ configured: true, items });
  } catch {
    return json({ configured: true, items: [], error: "Could not reach Finnhub." });
  }
}
