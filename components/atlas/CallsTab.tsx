"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  TIMING_LABEL,
  daysTo,
  entriesFor,
  fmtDate,
  nextCheckOf,
  probabilityOf,
  timingOf,
  verdictOf,
} from "@/lib/atlas/calc";
import type { Call, NewsItem, Timing, Verdict } from "@/lib/atlas/types";
import Chart, { type ChartLevel, type ChartMark } from "./Chart";
import type { LedgerApi } from "./useLedger";

type Filter = "all" | Timing | "scored";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "early", label: "Early" },
  { id: "between", label: "In between" },
  { id: "late", label: "Late" },
  { id: "scored", label: "Scored" },
];

export default function CallsTab({ L }: { L: LedgerApi }) {
  const { calls, entries } = L.ledger;
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const shown = calls.filter((c) => {
    if (filter === "all") return true;
    if (filter === "scored") return verdictOf(entries, c.id) !== null;
    return timingOf(entries, c.id) === filter;
  });

  return (
    <>
      <div className="ax-chips" role="group" aria-label="Filter calls">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>

      {shown.length === 0 && <p className="ax-empty">No calls match this filter.</p>}

      {shown.map((c) => {
        const timing = timingOf(entries, c.id);
        const verdict = verdictOf(entries, c.id);
        const due = nextCheckOf(c, entries);
        const isOpen = openId === c.id;
        return (
          <article key={c.id} className="ax-card ax-call">
            <button type="button" className="ax-call__head" aria-expanded={isOpen} onClick={() => setOpenId(isOpen ? null : c.id)}>
              <span className="ax-call__num">No. {c.num}</span>
              <span className="ax-call__title">{c.title}</span>
              <span className="ax-call__meta">
                {timing && <span className={`ax-pill ax-pill--${timing}`}>{TIMING_LABEL[timing]}</span>}
                {verdict ? (
                  <span className={`ax-pill ax-pill--${verdict}`}>{verdict}</span>
                ) : (
                  <span className="ax-muted">
                    Check {fmtDate(due)} ({daysTo(due)}d)
                  </span>
                )}
              </span>
            </button>
            {isOpen && <CallDetail L={L} call={c} />}
          </article>
        );
      })}
    </>
  );
}

function CallDetail({ L, call }: { L: LedgerApi; call: Call }) {
  const { entries, positions, plans, fills } = L.ledger;
  const log = entriesFor(entries, call.id);
  const position = positions.find((p) => p.call_id === call.id && !p.skip && p.ticker);
  const plan = plans.find((p) => p.call_id === call.id);
  const symbol = position?.ticker ?? plan?.ticker ?? null;
  const probability = probabilityOf(call, entries);

  const levels: ChartLevel[] = [];
  if (plan && plan.ticker === symbol && plan.instrument === "stock") {
    if (plan.entry_low) levels.push({ price: plan.entry_low, label: "Entry low", tone: "entry" });
    if (plan.entry_high) levels.push({ price: plan.entry_high, label: "Entry high", tone: "entry" });
    if (plan.stop) levels.push({ price: plan.stop, label: "Stop", tone: "stop" });
    if (plan.target) levels.push({ price: plan.target, label: "Target", tone: "target" });
  }
  const openFill = position ? fills.find((f) => f.position_id === position.id && f.kind === "open") : undefined;
  if (openFill) levels.push({ price: openFill.price, label: "Paper entry", tone: "fill" });

  const marks: ChartMark[] = [{ date: call.logged_on, label: "Call logged" }];
  if (openFill) marks.push({ date: openFill.at, label: "Paper entry" });

  return (
    <div className="ax-call__body">
      <h3>Mechanism</h3>
      <p>{call.mechanism}</p>

      <h3>Evidence on file</h3>
      <ul>
        {call.evidence.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>

      <h3>What would prove it wrong</h3>
      <ul className="ax-wrong">
        {call.invalidation.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>

      <dl className="ax-facts">
        <div>
          <dt>Logged</dt>
          <dd>{fmtDate(call.logged_on)}</dd>
        </div>
        <div>
          <dt>Horizon</dt>
          <dd>{call.horizon ?? "—"}</dd>
        </div>
        <div>
          <dt>Confidence</dt>
          <dd>{call.confidence ?? "—"}</dd>
        </div>
        <div>
          <dt>Probability</dt>
          <dd>{probability === null ? "Not set" : `${Math.round(probability * 100)}%`}</dd>
        </div>
      </dl>
      <p className="ax-muted">Watching: {call.watchlist}</p>

      {symbol && (
        <>
          <h3>{symbol} chart</h3>
          <Chart api={L.api} symbol={symbol} levels={levels} marks={marks} />
          <News api={L.api} symbol={symbol} />
        </>
      )}

      <h3>Record</h3>
      <ol className="ax-log">
        {log.map((e) => (
          <li key={e.id}>
            <p className="ax-log__meta">
              {fmtDate(e.at)} · {e.kind}
              {e.timing && ` · ${TIMING_LABEL[e.timing]}`}
              {e.verdict && ` · ${e.verdict}`}
              {e.probability !== null && ` · ${Math.round(e.probability * 100)}%`}
              {e.next_check && ` · next check ${fmtDate(e.next_check)}`}
            </p>
            {e.text && <p>{e.text}</p>}
          </li>
        ))}
      </ol>

      <AddEntry L={L} call={call} />
    </div>
  );
}

function News({ api, symbol }: { api: LedgerApi["api"]; symbol: string }) {
  const [items, setItems] = useState<NewsItem[] | null>(null);
  const [configured, setConfigured] = useState(true);

  useEffect(() => {
    let stop = false;
    setItems(null);
    api<{ configured: boolean; items: NewsItem[] }>(`/api/atlas/news?symbol=${encodeURIComponent(symbol)}`).then((res) => {
      if (stop) return;
      setConfigured(res?.configured ?? true);
      setItems(res?.items ?? []);
    });
    return () => {
      stop = true;
    };
  }, [api, symbol]);

  if (!configured) return null;
  return (
    <>
      <h3>{symbol} headlines, last 10 days</h3>
      {items === null && <p className="ax-empty">Loading headlines…</p>}
      {items?.length === 0 && <p className="ax-empty">No headlines returned.</p>}
      <ul className="ax-news">
        {items?.map((n) => (
          <li key={n.url}>
            <a href={n.url} target="_blank" rel="noreferrer">
              {n.headline}
            </a>
            <span className="ax-muted">
              {n.source}
              {n.at ? ` · ${new Date(n.at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}
            </span>
          </li>
        ))}
      </ul>
      <p className="ax-fine">
        Headlines via Finnhub. Repeated copies of one headline are shown once; they still count as one source.
      </p>
    </>
  );
}

type Mode = "note" | "tag" | "score" | "probability";

function AddEntry({ L, call }: { L: LedgerApi; call: Call }) {
  const [mode, setMode] = useState<Mode>("note");
  const [text, setText] = useState("");
  const [timing, setTiming] = useState<Timing>("between");
  const [verdict, setVerdict] = useState<Verdict>("right");
  const [prob, setProb] = useState("70");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const row: Record<string, unknown> = { call_id: call.id, kind: mode, text: text.trim() };
    if (mode === "tag") row.timing = timing;
    if (mode === "score") row.verdict = verdict;
    if (mode === "probability") {
      const p = Number(prob);
      if (!Number.isFinite(p) || p < 1 || p > 99) {
        setMessage("Enter a probability between 1 and 99.");
        return;
      }
      row.probability = p / 100;
    }
    if (mode !== "probability" && !row.text) {
      setMessage("Write a sentence on why. The record is permanent, so the reason matters.");
      return;
    }
    setBusy(true);
    const err = await L.add("atlas_entries", row);
    setBusy(false);
    setMessage(err ?? "Added to the record.");
    if (!err) setText("");
  };

  return (
    <form className="ax-form ax-form--inline" onSubmit={submit}>
      <h3>Add to the record</h3>
      <div className="ax-chips" role="group" aria-label="Kind of entry">
        {(["note", "tag", "score", "probability"] as Mode[]).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
            {m === "tag" ? "Timing tag" : m[0].toUpperCase() + m.slice(1)}
          </button>
        ))}
      </div>

      {mode === "tag" && (
        <label>
          Timing
          <select value={timing} onChange={(e) => setTiming(e.target.value as Timing)}>
            <option value="early">Early: before it&rsquo;s widely known</option>
            <option value="between">In between</option>
            <option value="late">Late: already consensus</option>
          </select>
        </label>
      )}
      {mode === "score" && (
        <>
          <label>
            Verdict
            <select value={verdict} onChange={(e) => setVerdict(e.target.value as Verdict)}>
              <option value="right">Right</option>
              <option value="partly">Partly</option>
              <option value="wrong">Wrong</option>
            </select>
          </label>
        </>
      )}
      {mode === "probability" && (
        <label>
          How likely is this call to be right, in percent?
          <input type="number" inputMode="numeric" min={1} max={99} value={prob} onChange={(e) => setProb(e.target.value)} />
        </label>
      )}
      <label>
        {mode === "probability" ? "Why (optional)" : "What happened and why"}
        <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <button type="submit" className="ax-btn" disabled={busy}>
        Add permanently
      </button>
      {message && <p className="ax-muted" role="status">{message}</p>}
    </form>
  );
}
