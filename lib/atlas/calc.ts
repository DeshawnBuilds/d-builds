import type { Call, Entry, Fill, Instrument, Timing, Verdict } from "./types";

export const TIMING_LABEL: Record<Timing, string> = { early: "Early", between: "In between", late: "Late" };

// ---------- ledger helpers ----------

export function entriesFor(entries: Entry[], callId: string, kind?: Entry["kind"]): Entry[] {
  return entries
    .filter((e) => e.call_id === callId && (!kind || e.kind === kind))
    .sort((a, b) => a.at.localeCompare(b.at));
}

function latest(entries: Entry[], callId: string, kind: Entry["kind"]): Entry | undefined {
  return entriesFor(entries, callId, kind).at(-1);
}

export function verdictOf(entries: Entry[], callId: string): Verdict | null {
  return latest(entries, callId, "score")?.verdict ?? null;
}

export function timingOf(entries: Entry[], callId: string): Timing | null {
  return latest(entries, callId, "tag")?.timing ?? null;
}

/** The latest re-check date set after a score, otherwise the call's original date. */
export function nextCheckOf(call: Call, entries: Entry[]): string {
  const dated = entriesFor(entries, call.id).filter((e) => e.next_check);
  return dated.at(-1)?.next_check ?? call.check_on;
}

export function probabilityOf(call: Call, entries: Entry[]): number | null {
  return latest(entries, call.id, "probability")?.probability ?? call.probability;
}

/** Whole days from today (local) to an ISO date. Negative means overdue. */
export function daysTo(isoDate: string, now = new Date()): number {
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  const target = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86_400_000);
}

export function fmtDate(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function money(n: number | null | undefined, digits = 2): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: digits });
}

export function pct(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return `${n >= 0 ? "+" : ""}${(n * 100).toFixed(digits)}%`;
}

/**
 * Brier score over calls that have both a probability and a clear right/wrong
 * score. "Partly" is left out because it has no agreed numeric outcome.
 */
export function brier(calls: Call[], entries: Entry[]): { score: number | null; n: number } {
  let sum = 0;
  let n = 0;
  for (const c of calls) {
    const p = probabilityOf(c, entries);
    const v = verdictOf(entries, c.id);
    if (p === null || (v !== "right" && v !== "wrong")) continue;
    const outcome = v === "right" ? 1 : 0;
    sum += (p - outcome) ** 2;
    n += 1;
  }
  return { score: n ? sum / n : null, n };
}

// ---------- paper performance ----------

export type Perf = { ret: number; bench: number | null; diff: number | null };

/** Return since the logged entry price, against the benchmark's return over the same span. */
export function perf(open: Fill | undefined, last: number | undefined, benchLast: number | undefined): Perf | null {
  if (!open || !last) return null;
  const ret = last / open.price - 1;
  const bench = open.bench_price && benchLast ? benchLast / open.bench_price - 1 : null;
  return { ret, bench, diff: bench === null ? null : ret - bench };
}

// ---------- entry plan math ----------

export type PlanInput = {
  instrument: Instrument;
  side: "long" | "short";
  entryLow: number | null;
  entryHigh: number | null;
  stop: number | null;
  target: number | null;
  account: number | null;
  riskPct: number | null;
  strike: number | null;
  premium: number | null;
};

export type PlanMath = {
  /** Worst price inside the entry zone: the top for a long, the bottom for a short. */
  entry: number | null;
  riskBudget: number | null;
  qty: number | null;
  maxLoss: number | null;
  rewardRisk: number | null;
  positionValue: number | null;
  pctOfAccount: number | null;
  breakeven: number | null;
  maxGain: number | null;
  problems: string[];
};

const ok = (n: number | null): n is number => n !== null && Number.isFinite(n) && n > 0;

export function planMath(p: PlanInput): PlanMath {
  const problems: string[] = [];
  const out: PlanMath = {
    entry: null,
    riskBudget: null,
    qty: null,
    maxLoss: null,
    rewardRisk: null,
    positionValue: null,
    pctOfAccount: null,
    breakeven: null,
    maxGain: null,
    problems,
  };

  if (ok(p.account) && ok(p.riskPct)) out.riskBudget = (p.account * p.riskPct) / 100;

  if (p.instrument === "stock") {
    const lo = p.entryLow ?? p.entryHigh;
    const hi = p.entryHigh ?? p.entryLow;
    if (!ok(lo) || !ok(hi)) return out;
    if (lo > hi) problems.push("Entry zone: the low is above the high.");
    const entry = p.side === "long" ? Math.max(lo, hi) : Math.min(lo, hi);
    out.entry = entry;
    if (!ok(p.stop)) return out;
    const perShare = p.side === "long" ? entry - p.stop : p.stop - entry;
    if (perShare <= 0) {
      problems.push(
        p.side === "long"
          ? "The stop has to sit below the entry zone for a long."
          : "The stop has to sit above the entry zone for a short.",
      );
      return out;
    }
    if (ok(p.target)) {
      const reward = p.side === "long" ? p.target - entry : entry - p.target;
      if (reward <= 0) problems.push("The target is on the wrong side of the entry.");
      else out.rewardRisk = reward / perShare;
    }
    if (out.riskBudget !== null) {
      const qty = Math.floor(out.riskBudget / perShare);
      out.qty = qty;
      out.maxLoss = qty * perShare;
      out.positionValue = qty * entry;
      out.pctOfAccount = ok(p.account) ? out.positionValue / p.account : null;
      if (qty < 1) problems.push("The risk budget is too small for one share at this stop distance.");
    }
    return out;
  }

  // Long put or long call: the premium paid is the most that can be lost.
  if (!ok(p.strike) || !ok(p.premium)) return out;
  out.entry = p.premium;
  const perContract = p.premium * 100;
  out.breakeven = p.instrument === "put" ? p.strike - p.premium : p.strike + p.premium;
  if (out.breakeven <= 0) problems.push("The premium is larger than the strike.");
  let contracts: number | null = null;
  if (out.riskBudget !== null) {
    contracts = Math.floor(out.riskBudget / perContract);
    out.qty = contracts;
    out.maxLoss = contracts * perContract;
    out.positionValue = out.maxLoss;
    out.pctOfAccount = ok(p.account) ? out.maxLoss / p.account : null;
    if (contracts < 1) problems.push("The risk budget is smaller than the cost of one contract.");
  }
  if (p.instrument === "put") out.maxGain = Math.max(out.breakeven, 0) * 100 * (contracts ?? 1);
  if (ok(p.target)) {
    const payoff = optionPayoff(p.instrument, p.strike, p.premium, p.target);
    if (payoff <= 0) problems.push("At the target price this option expires at a loss.");
    else out.rewardRisk = payoff / p.premium;
  }
  return out;
}

/** Profit or loss per share at expiry for one long option. */
export function optionPayoff(instrument: "put" | "call", strike: number, premium: number, underlying: number): number {
  const intrinsic = instrument === "put" ? Math.max(strike - underlying, 0) : Math.max(underlying - strike, 0);
  return intrinsic - premium;
}

export const CHECKLIST = [
  "The thesis is written down in one sentence.",
  "What would prove it wrong is something I can measure.",
  "I checked for earnings or events inside the holding window.",
  "The size comes from the stop distance and my risk rule, not from conviction.",
  "The reward-to-risk meets my minimum.",
  "I wrote how this fails (pre-mortem).",
  "I would still take this entry if the price were 5% worse.",
] as const;

/** A place to look a price up by hand when no live quote is available. */
export function priceLink(symbol: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(`${symbol} stock price`)}`;
}
