import { cleanSymbols, isOwnerRequest, json } from "@/lib/atlas/server";
import type { Bar } from "@/lib/atlas/types";

export const dynamic = "force-dynamic";

type TiingoBar = {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  adjOpen?: number;
  adjHigh?: number;
  adjLow?: number;
  adjClose?: number;
};

/** About two years of daily candles from Tiingo. Answers the ledger owner only. */
export async function GET(request: Request) {
  if (!(await isOwnerRequest(request))) return json({ error: "Not signed in as the ledger owner." }, 401);

  const key = process.env.TIINGO_API_KEY;
  if (!key) return json({ configured: false, bars: [] });

  const [symbol] = cleanSymbols(new URL(request.url).searchParams.get("symbol"), 1);
  if (!symbol) return json({ error: "Missing or invalid symbol." }, 400);

  const start = new Date(Date.now() - 730 * 86_400_000).toISOString().slice(0, 10);
  // Tiingo writes share classes with a dash (BRK-B), not a dot.
  const ticker = symbol.replace(".", "-").toLowerCase();

  try {
    const res = await fetch(
      `https://api.tiingo.com/tiingo/daily/${encodeURIComponent(ticker)}/prices?startDate=${start}`,
      { headers: { "Content-Type": "application/json", Authorization: `Token ${key}` }, next: { revalidate: 3600 } },
    );
    if (!res.ok) return json({ configured: true, bars: [], error: `Tiingo answered ${res.status} for ${symbol}.` });
    const rows = (await res.json()) as TiingoBar[];
    const bars: Bar[] = rows.map((r) => ({
      time: r.date.slice(0, 10),
      open: r.adjOpen ?? r.open,
      high: r.adjHigh ?? r.high,
      low: r.adjLow ?? r.low,
      close: r.adjClose ?? r.close,
    }));
    return json({ configured: true, bars });
  } catch {
    return json({ configured: true, bars: [], error: `Could not reach Tiingo for ${symbol}.` });
  }
}
