export type Timing = "early" | "between" | "late";
export type Verdict = "right" | "wrong" | "partly";
export type EntryKind = "note" | "tag" | "score" | "amend" | "recheck" | "probability";
export type Instrument = "stock" | "put" | "call";

export type Call = {
  id: string;
  num: number;
  title: string;
  mechanism: string;
  evidence: string[];
  invalidation: string[];
  confidence: string | null;
  horizon: string | null;
  watchlist: string | null;
  layer: string | null;
  logged_on: string;
  research_as_of: string | null;
  check_on: string;
  check_note: string | null;
  probability: number | null;
};

export type Entry = {
  id: string;
  call_id: string;
  kind: EntryKind;
  timing: Timing | null;
  verdict: Verdict | null;
  next_check: string | null;
  probability: number | null;
  text: string;
  at: string;
};

export type Position = {
  id: string;
  call_id: string;
  skip: boolean;
  reason: string | null;
  ticker: string | null;
  name: string | null;
  benchmark: string | null;
  edge: string | null;
  price_question: string | null;
  exit_rule: string | null;
  note: string | null;
  opened_at: string | null;
};

export type Plan = {
  id: string;
  call_id: string | null;
  ticker: string;
  instrument: Instrument;
  side: "long" | "short";
  thesis_line: string;
  trigger_text: string | null;
  entry_low: number | null;
  entry_high: number | null;
  stop: number | null;
  target: number | null;
  time_stop: string | null;
  account: number | null;
  risk_pct: number | null;
  qty: number | null;
  max_loss: number | null;
  reward_risk: number | null;
  strike: number | null;
  expiry: string | null;
  premium: number | null;
  contracts: number | null;
  breakeven: number | null;
  premortem: string | null;
  checklist: string[];
  created_at: string;
};

export type Fill = {
  id: string;
  position_id: string | null;
  plan_id: string | null;
  kind: "open" | "close";
  ticker: string;
  price: number;
  bench_ticker: string | null;
  bench_price: number | null;
  qty: number | null;
  source: string;
  note: string | null;
  at: string;
};

export type EvidenceCheck = {
  id: string;
  hunch: string;
  scope: string | null;
  assessed_by: string | null;
  at: string;
  result: {
    verdict?: string;
    assessment?: Record<string, { level: string; why: string }>;
    missing?: string[];
  };
};

export type Quote = { price: number; prevClose: number; change: number; pct: number; t: number };
export type Quotes = Record<string, Quote>;
export type Bar = { time: string; open: number; high: number; low: number; close: number };
export type NewsItem = { headline: string; source: string; url: string; at: number; summary: string };

export type Ledger = {
  calls: Call[];
  entries: Entry[];
  positions: Position[];
  plans: Plan[];
  fills: Fill[];
  checks: EvidenceCheck[];
};
