"use client";

import { useMemo, useState, type FormEvent } from "react";
import { CHECKLIST, daysTo, fmtDate, money, nextCheckOf, optionPayoff, planMath, priceLink } from "@/lib/atlas/calc";
import type { Instrument, Plan, Quotes } from "@/lib/atlas/types";
import Chart, { type ChartLevel } from "./Chart";
import type { LedgerApi } from "./useLedger";

const num = (s: string): number | null => {
  const n = Number(s);
  return s.trim() !== "" && Number.isFinite(n) ? n : null;
};

export default function PlanTab({ L, quotes }: { L: LedgerApi; quotes: Quotes }) {
  const { calls, entries, plans } = L.ledger;
  const [cardId, setCardId] = useState<string | null>(null);

  const [callId, setCallId] = useState("");
  const [ticker, setTicker] = useState("");
  const [instrument, setInstrument] = useState<Instrument>("stock");
  const [side, setSide] = useState<"long" | "short">("long");
  const [thesis, setThesis] = useState("");
  const [trigger, setTrigger] = useState("");
  const [entryLow, setEntryLow] = useState("");
  const [entryHigh, setEntryHigh] = useState("");
  const [stop, setStop] = useState("");
  const [target, setTarget] = useState("");
  const [timeStop, setTimeStop] = useState("");
  const [account, setAccount] = useState("10000");
  const [riskPct, setRiskPct] = useState("1");
  const [strike, setStrike] = useState("");
  const [expiry, setExpiry] = useState("");
  const [premium, setPremium] = useState("");
  const [premortem, setPremortem] = useState("");
  const [checked, setChecked] = useState<boolean[]>(() => CHECKLIST.map(() => false));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const symbol = ticker.trim().toUpperCase();
  const validSymbol = /^[A-Z][A-Z0-9.\-]{0,9}$/.test(symbol);
  const call = calls.find((c) => c.id === callId);
  const isOption = instrument !== "stock";

  const math = useMemo(
    () =>
      planMath({
        instrument,
        side: isOption ? "long" : side,
        entryLow: num(entryLow),
        entryHigh: num(entryHigh),
        stop: num(stop),
        target: num(target),
        account: num(account),
        riskPct: num(riskPct),
        strike: num(strike),
        premium: num(premium),
      }),
    [instrument, isOption, side, entryLow, entryHigh, stop, target, account, riskPct, strike, premium],
  );

  const warnings = [...math.problems];
  if (isOption && expiry) {
    if (daysTo(expiry) < 0) warnings.push("The expiry is in the past.");
    if (call && expiry < nextCheckOf(call, entries)) {
      warnings.push(`The option expires before this call's check date (${fmtDate(nextCheckOf(call, entries))}).`);
    }
    if (timeStop && expiry < timeStop) warnings.push("The option expires before the time stop.");
  }

  const allChecked = checked.every(Boolean);
  const complete =
    validSymbol &&
    thesis.trim().length > 0 &&
    premortem.trim().length > 0 &&
    math.qty !== null &&
    math.qty >= 1 &&
    math.problems.length === 0 &&
    (isOption ? Boolean(expiry) : num(stop) !== null && num(target) !== null);

  const levels: ChartLevel[] = [];
  if (!isOption) {
    const lo = num(entryLow);
    const hi = num(entryHigh);
    const st = num(stop);
    const tg = num(target);
    if (lo) levels.push({ price: lo, label: "Entry low", tone: "entry" });
    if (hi) levels.push({ price: hi, label: "Entry high", tone: "entry" });
    if (st) levels.push({ price: st, label: "Stop", tone: "stop" });
    if (tg) levels.push({ price: tg, label: "Target", tone: "target" });
  } else {
    const k = num(strike);
    const tg = num(target);
    if (k) levels.push({ price: k, label: "Strike", tone: "entry" });
    if (math.breakeven) levels.push({ price: math.breakeven, label: "Breakeven", tone: "stop" });
    if (tg) levels.push({ price: tg, label: "Target", tone: "target" });
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!complete || !allChecked) return;
    setBusy(true);
    const err = await L.add("atlas_plans", {
      call_id: callId || null,
      ticker: symbol,
      instrument,
      side: isOption ? "long" : side,
      thesis_line: thesis.trim(),
      trigger_text: trigger.trim() || null,
      entry_low: isOption ? null : num(entryLow) ?? num(entryHigh),
      entry_high: isOption ? null : num(entryHigh) ?? num(entryLow),
      stop: isOption ? null : num(stop),
      target: num(target),
      time_stop: timeStop || null,
      account: num(account),
      risk_pct: num(riskPct),
      qty: isOption ? null : math.qty,
      max_loss: math.maxLoss,
      reward_risk: math.rewardRisk,
      strike: isOption ? num(strike) : null,
      expiry: isOption ? expiry : null,
      premium: isOption ? num(premium) : null,
      contracts: isOption ? math.qty : null,
      breakeven: math.breakeven,
      premortem: premortem.trim(),
      checklist: [...CHECKLIST],
    });
    setBusy(false);
    if (err) {
      setMessage(err);
      return;
    }
    setMessage("Plan armed and added to the ledger. The entry card is below.");
    setChecked(CHECKLIST.map(() => false));
  };

  const card = plans.find((p) => p.id === cardId) ?? null;
  if (card) return <EntryCard plan={card} callTitle={calls.find((c) => c.id === card.call_id)?.title} onBack={() => setCardId(null)} />;

  const q = validSymbol ? quotes[symbol] : undefined;

  return (
    <>
      <form className="ax-card ax-form" onSubmit={submit}>
        <div className="ax-card__head">
          <h2>Entry plan</h2>
          <span className="ax-muted">Paper only</span>
        </div>
        <p className="ax-muted">
          Write the plan here first. When every box is checked it becomes an entry card you can carry into your
          brokerage app. Nothing on this page places an order.
        </p>

        <label>
          Which call does this express?
          <select
            value={callId}
            onChange={(e) => {
              setCallId(e.target.value);
              const c = calls.find((x) => x.id === e.target.value);
              if (c && !thesis) setThesis(c.title);
            }}
          >
            <option value="">No call (standalone)</option>
            {calls.map((c) => (
              <option key={c.id} value={c.id}>
                No. {c.num} · {c.title}
              </option>
            ))}
          </select>
        </label>

        <div className="ax-grid2">
          <label>
            Ticker
            <input type="text" autoCapitalize="characters" autoComplete="off" value={ticker} onChange={(e) => setTicker(e.target.value)} />
          </label>
          <label>
            Instrument
            <select value={instrument} onChange={(e) => setInstrument(e.target.value as Instrument)}>
              <option value="stock">Shares</option>
              <option value="put">Long put</option>
              <option value="call">Long call</option>
            </select>
          </label>
        </div>
        {validSymbol && (
          <p className="ax-muted">
            {q ? `${symbol} last ${q.price.toFixed(2)}. ` : ""}
            <a href={priceLink(symbol)} target="_blank" rel="noreferrer">
              Look up {symbol}
            </a>
          </p>
        )}

        <label>
          Thesis in one sentence
          <textarea rows={2} value={thesis} onChange={(e) => setThesis(e.target.value)} />
        </label>
        <label>
          Trigger: what has to happen before I enter (optional)
          <input type="text" value={trigger} onChange={(e) => setTrigger(e.target.value)} />
        </label>

        {!isOption && (
          <>
            <label>
              Direction
              <select value={side} onChange={(e) => setSide(e.target.value as "long" | "short")}>
                <option value="long">Long (expect it to rise)</option>
                <option value="short">Short (expect it to fall)</option>
              </select>
            </label>
            <div className="ax-grid2">
              <label>
                Entry zone low
                <input type="number" inputMode="decimal" step="any" min="0" value={entryLow} onChange={(e) => setEntryLow(e.target.value)} />
              </label>
              <label>
                Entry zone high
                <input type="number" inputMode="decimal" step="any" min="0" value={entryHigh} onChange={(e) => setEntryHigh(e.target.value)} />
              </label>
              <label>
                Stop: I&rsquo;m wrong at
                <input type="number" inputMode="decimal" step="any" min="0" value={stop} onChange={(e) => setStop(e.target.value)} />
              </label>
              <label>
                Target
                <input type="number" inputMode="decimal" step="any" min="0" value={target} onChange={(e) => setTarget(e.target.value)} />
              </label>
            </div>
          </>
        )}

        {isOption && (
          <div className="ax-grid2">
            <label>
              Strike
              <input type="number" inputMode="decimal" step="any" min="0" value={strike} onChange={(e) => setStrike(e.target.value)} />
            </label>
            <label>
              Expiry
              <input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} />
            </label>
            <label>
              Premium per share (mid)
              <input type="number" inputMode="decimal" step="any" min="0" value={premium} onChange={(e) => setPremium(e.target.value)} />
            </label>
            <label>
              Target price of the stock
              <input type="number" inputMode="decimal" step="any" min="0" value={target} onChange={(e) => setTarget(e.target.value)} />
            </label>
          </div>
        )}

        <div className="ax-grid2">
          <label>
            Hypothetical account ($)
            <input type="number" inputMode="decimal" step="any" min="0" value={account} onChange={(e) => setAccount(e.target.value)} />
          </label>
          <label>
            Risk on this idea (% of account)
            <input type="number" inputMode="decimal" step="any" min="0" max="100" value={riskPct} onChange={(e) => setRiskPct(e.target.value)} />
          </label>
        </div>
        <label>
          Time stop: exit if nothing has happened by (optional)
          <input type="date" value={timeStop} onChange={(e) => setTimeStop(e.target.value)} />
        </label>

        <dl className="ax-facts ax-facts--calc" aria-live="polite">
          <div>
            <dt>Risk budget</dt>
            <dd>{money(math.riskBudget)}</dd>
          </div>
          <div>
            <dt>{isOption ? "Contracts" : "Shares"}</dt>
            <dd>{math.qty ?? "—"}</dd>
          </div>
          <div>
            <dt>Max loss</dt>
            <dd>{money(math.maxLoss)}</dd>
          </div>
          <div>
            <dt>Reward to risk</dt>
            <dd>{math.rewardRisk ? `${math.rewardRisk.toFixed(1)} : 1` : "—"}</dd>
          </div>
          <div>
            <dt>{isOption ? "Premium outlay" : "Position size"}</dt>
            <dd>
              {money(math.positionValue, 0)}
              {math.pctOfAccount !== null && ` (${(math.pctOfAccount * 100).toFixed(1)}%)`}
            </dd>
          </div>
          {isOption && (
            <div>
              <dt>Breakeven at expiry</dt>
              <dd>{money(math.breakeven)}</dd>
            </div>
          )}
        </dl>
        {isOption && (
          <p className="ax-fine">
            A long option can lose the whole premium. Type the premium from your broker&rsquo;s option chain; this page
            has no live options data. Figures are at expiry and ignore fees.
          </p>
        )}
        {warnings.map((w) => (
          <p key={w} className="ax-alert">
            {w}
          </p>
        ))}

        {isOption && num(strike) && num(premium) && (
          <Payoff instrument={instrument as "put" | "call"} strike={num(strike)!} premium={num(premium)!} target={num(target)} />
        )}

        {validSymbol && <Chart api={L.api} symbol={symbol} levels={levels} />}

        <label>
          Pre-mortem: it&rsquo;s the check date and this failed. Why?
          <textarea rows={3} value={premortem} onChange={(e) => setPremortem(e.target.value)} />
        </label>

        <fieldset className="ax-checks">
          <legend>Before I arm this plan</legend>
          {CHECKLIST.map((item, i) => (
            <label key={item}>
              <input
                type="checkbox"
                checked={checked[i]}
                onChange={(e) => setChecked((prev) => prev.map((v, j) => (j === i ? e.target.checked : v)))}
              />
              <span>{item}</span>
            </label>
          ))}
        </fieldset>

        <button type="submit" className="ax-btn" disabled={busy || !complete || !allChecked}>
          Arm plan
        </button>
        {!complete && (
          <p className="ax-muted">
            Still needed: ticker, thesis, {isOption ? "strike, expiry, premium" : "entry zone, stop, target"}, a
            pre-mortem, and a size of at least one {isOption ? "contract" : "share"}.
          </p>
        )}
        {complete && !allChecked && <p className="ax-muted">Check every box to arm the plan.</p>}
        {message && <p className="ax-muted" role="status">{message}</p>}
      </form>

      <section className="ax-card">
        <div className="ax-card__head">
          <h2>Armed plans</h2>
          <span className="ax-muted">{plans.length}</span>
        </div>
        {plans.length === 0 && <p className="ax-empty">No plans yet. An armed plan is permanent, like every ledger row.</p>}
        <ul className="ax-list">
          {plans.map((p) => (
            <li key={p.id}>
              <span>
                {p.ticker} · {p.instrument === "stock" ? `${p.side} shares` : `long ${p.instrument}`}
                <span className="ax-muted"> · {fmtDate(p.created_at)}</span>
              </span>
              <button type="button" className="ax-ghost" onClick={() => setCardId(p.id)}>
                Entry card
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Payoff({ instrument, strike, premium, target }: { instrument: "put" | "call"; strike: number; premium: number; target: number | null }) {
  const W = 320;
  const H = 150;
  const lo = strike * 0.6;
  const hi = strike * 1.4;
  const maxProfit = Math.max(optionPayoff(instrument, strike, premium, lo), optionPayoff(instrument, strike, premium, hi));
  const top = Math.max(maxProfit, premium);
  const x = (price: number) => ((price - lo) / (hi - lo)) * W;
  const y = (pl: number) => H / 2 - (pl / top) * (H / 2 - 12);
  const points = [lo, strike, hi].map((p) => `${x(p).toFixed(1)},${y(optionPayoff(instrument, strike, premium, p)).toFixed(1)}`).join(" ");
  const breakeven = instrument === "put" ? strike - premium : strike + premium;

  return (
    <figure className="ax-payoff">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Profit and loss at expiry for one long ${instrument}`}>
        <line x1="0" x2={W} y1={y(0)} y2={y(0)} className="ax-payoff__zero" />
        <polyline points={points} className="ax-payoff__line" />
        <line x1={x(breakeven)} x2={x(breakeven)} y1="8" y2={H - 8} className="ax-payoff__be" />
        {target !== null && target > lo && target < hi && (
          <line x1={x(target)} x2={x(target)} y1="8" y2={H - 8} className="ax-payoff__target" />
        )}
      </svg>
      <figcaption>
        Per share at expiry: the most you can lose is {money(premium)}, if the stock finishes{" "}
        {instrument === "put" ? "at or above" : "at or below"} the strike. Breakeven {money(breakeven)}
        {target !== null && `; at ${money(target)} the result is ${money(optionPayoff(instrument, strike, premium, target))}`}.
      </figcaption>
    </figure>
  );
}

function EntryCard({ plan, callTitle, onBack }: { plan: Plan; callTitle?: string; onBack: () => void }) {
  const isOption = plan.instrument !== "stock";
  return (
    <section className="ax-entrycard">
      <div className="ax-row ax-noprint">
        <button type="button" className="ax-ghost" onClick={onBack}>
          ← Back
        </button>
        <button type="button" className="ax-btn" onClick={() => window.print()}>
          Print or save as PDF
        </button>
      </div>
      <article className="ax-card ax-ticket">
        <p className="ax-kicker">ATLAS entry card · paper plan</p>
        <h2>
          {plan.ticker}{" "}
          <span className="ax-muted">{isOption ? `long ${plan.instrument}` : `${plan.side} shares`}</span>
        </h2>
        <p>{plan.thesis_line}</p>
        {callTitle && <p className="ax-muted">From call: {callTitle}</p>}
        {plan.trigger_text && (
          <p>
            <strong>Trigger:</strong> {plan.trigger_text}
          </p>
        )}
        <dl className="ax-facts">
          {isOption ? (
            <>
              <div>
                <dt>Contract</dt>
                <dd>
                  {money(plan.strike)} {plan.instrument}, {plan.expiry ? fmtDate(plan.expiry) : "—"}
                </dd>
              </div>
              <div>
                <dt>Premium (planned)</dt>
                <dd>{money(plan.premium)}</dd>
              </div>
              <div>
                <dt>Contracts</dt>
                <dd>{plan.contracts ?? "—"}</dd>
              </div>
              <div>
                <dt>Breakeven</dt>
                <dd>{money(plan.breakeven)}</dd>
              </div>
            </>
          ) : (
            <>
              <div>
                <dt>Entry zone</dt>
                <dd>
                  {money(plan.entry_low)} to {money(plan.entry_high)}
                </dd>
              </div>
              <div>
                <dt>Stop</dt>
                <dd>{money(plan.stop)}</dd>
              </div>
              <div>
                <dt>Shares</dt>
                <dd>{plan.qty ?? "—"}</dd>
              </div>
            </>
          )}
          <div>
            <dt>Target</dt>
            <dd>{money(plan.target)}</dd>
          </div>
          <div>
            <dt>Max loss</dt>
            <dd>{money(plan.max_loss)}</dd>
          </div>
          <div>
            <dt>Reward to risk</dt>
            <dd>{plan.reward_risk ? `${plan.reward_risk.toFixed(1)} : 1` : "—"}</dd>
          </div>
          <div>
            <dt>Time stop</dt>
            <dd>{plan.time_stop ? fmtDate(plan.time_stop) : "None"}</dd>
          </div>
          <div>
            <dt>Sized on</dt>
            <dd>
              {money(plan.account, 0)} at {plan.risk_pct}% risk
            </dd>
          </div>
        </dl>
        {plan.premortem && (
          <p>
            <strong>How this fails:</strong> {plan.premortem}
          </p>
        )}
        <p className="ax-fine">
          Armed {fmtDate(plan.created_at)}. Hypothetical plan for research and learning. Not investment advice.
        </p>
      </article>
    </section>
  );
}
