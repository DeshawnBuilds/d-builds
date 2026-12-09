"use client";

import { useState, type FormEvent } from "react";
import { fmtDate, money, pct, perf, priceLink } from "@/lib/atlas/calc";
import type { Position } from "@/lib/atlas/types";
import type { LedgerApi, Market } from "./useLedger";

export default function PositionsTab({ L, market }: { L: LedgerApi; market: Market }) {
  const { positions, calls, fills } = L.ledger;
  const held = positions.filter((p) => !p.skip);
  const skipped = positions.filter((p) => p.skip);
  const callNum = (id: string) => calls.find((c) => c.id === id)?.num;

  return (
    <>
      <p className="ax-muted ax-intro">
        Paper positions test whether a call pays, measured against a benchmark. Entry prices are typed in by you and
        can&rsquo;t be changed afterwards.
      </p>

      {held.map((p) => {
        const open = fills.find((f) => f.position_id === p.id && f.kind === "open");
        const last = p.ticker ? market.quotes[p.ticker]?.price : undefined;
        const benchLast = p.benchmark ? market.quotes[p.benchmark]?.price : undefined;
        const result = perf(open, last, benchLast);
        return (
          <article key={p.id} className="ax-card">
            <div className="ax-card__head">
              <h2>
                {p.ticker} <span className="ax-muted">vs {p.benchmark}</span>
              </h2>
              <span className="ax-muted">Call No. {callNum(p.call_id)}</span>
            </div>
            <p>{p.name}</p>

            {open ? (
              <dl className="ax-facts">
                <div>
                  <dt>Entry ({fmtDate(open.at)})</dt>
                  <dd>{money(open.price)}</dd>
                </div>
                <div>
                  <dt>Last</dt>
                  <dd>{last ? money(last) : "—"}</dd>
                </div>
                <div>
                  <dt>Return</dt>
                  <dd className={result ? (result.ret >= 0 ? "ax-up" : "ax-down") : undefined}>{pct(result?.ret)}</dd>
                </div>
                <div>
                  <dt>{p.benchmark}</dt>
                  <dd>{pct(result?.bench)}</dd>
                </div>
                <div>
                  <dt>Difference</dt>
                  <dd className={result?.diff != null ? (result.diff >= 0 ? "ax-up" : "ax-down") : undefined}>
                    {pct(result?.diff)}
                  </dd>
                </div>
              </dl>
            ) : (
              <LogFill L={L} position={p} suggested={last} suggestedBench={benchLast} />
            )}
            {open && !last && (
              <p className="ax-muted">
                No live quote.{" "}
                <a href={priceLink(p.ticker ?? "")} target="_blank" rel="noreferrer">
                  Look up {p.ticker}
                </a>
              </p>
            )}

            <details>
              <summary>Why this position, and when it closes</summary>
              <p>
                <strong>Edge claimed: {p.edge}.</strong> {p.price_question}
              </p>
              <p>
                <strong>Exit rule:</strong> {p.exit_rule}
              </p>
              {p.note && <p className="ax-muted">{p.note}</p>}
            </details>
          </article>
        );
      })}

      {skipped.length > 0 && (
        <section className="ax-card">
          <div className="ax-card__head">
            <h2>No position taken</h2>
          </div>
          <ul className="ax-list ax-list--stack">
            {skipped.map((p) => (
              <li key={p.id}>
                <strong>Call No. {callNum(p.call_id)}</strong>
                <span className="ax-muted">{p.reason}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function LogFill({ L, position, suggested, suggestedBench }: { L: LedgerApi; position: Position; suggested?: number; suggestedBench?: number }) {
  const [price, setPrice] = useState("");
  const [bench, setBench] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const p = Number(price);
    const b = Number(bench);
    if (!(p > 0) || !(b > 0)) {
      setMessage("Enter both prices. The benchmark price is what makes the comparison fair.");
      return;
    }
    setBusy(true);
    const fromQuote = suggested !== undefined && p === suggested && suggestedBench !== undefined && b === suggestedBench;
    const err = await L.add("atlas_fills", {
      position_id: position.id,
      kind: "open",
      ticker: position.ticker,
      price: p,
      bench_ticker: position.benchmark,
      bench_price: b,
      source: fromQuote ? "quote" : "typed",
    });
    setBusy(false);
    if (err) setMessage(err);
  };

  return (
    <form className="ax-form ax-form--inline" onSubmit={submit}>
      <p className="ax-muted">
        No entry price yet, so there is nothing to measure. Log both prices from the same moment.{" "}
        <a href={priceLink(position.ticker ?? "")} target="_blank" rel="noreferrer">
          {position.ticker}
        </a>
        {" · "}
        <a href={priceLink(position.benchmark ?? "")} target="_blank" rel="noreferrer">
          {position.benchmark}
        </a>
      </p>
      <div className="ax-grid2">
        <label>
          {position.ticker} price
          <input type="number" inputMode="decimal" step="any" min="0" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <label>
          {position.benchmark} price
          <input type="number" inputMode="decimal" step="any" min="0" value={bench} onChange={(e) => setBench(e.target.value)} />
        </label>
      </div>
      <div className="ax-row">
        <button type="submit" className="ax-btn" disabled={busy}>
          Log entry permanently
        </button>
        {suggested !== undefined && suggestedBench !== undefined && (
          <button
            type="button"
            className="ax-ghost"
            onClick={() => {
              setPrice(String(suggested));
              setBench(String(suggestedBench));
            }}
          >
            Use live quotes
          </button>
        )}
      </div>
      {message && <p className="ax-alert">{message}</p>}
    </form>
  );
}
