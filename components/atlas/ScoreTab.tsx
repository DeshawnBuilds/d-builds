"use client";

import { useState } from "react";
import { TIMING_LABEL, brier, fmtDate, timingOf, verdictOf } from "@/lib/atlas/calc";
import type { Timing, Verdict } from "@/lib/atlas/types";
import type { LedgerApi } from "./useLedger";

type ChainResult = { ok: boolean; checked: number; head: string } | { error: string };

export default function ScoreTab({ L }: { L: LedgerApi }) {
  const { calls, entries, checks } = L.ledger;
  const [chain, setChain] = useState<ChainResult | null>(null);
  const [busy, setBusy] = useState(false);

  const tally: Record<Verdict, number> = { right: 0, partly: 0, wrong: 0 };
  const byTiming: Record<Timing, { total: number; scored: number; right: number }> = {
    early: { total: 0, scored: 0, right: 0 },
    between: { total: 0, scored: 0, right: 0 },
    late: { total: 0, scored: 0, right: 0 },
  };
  for (const c of calls) {
    const v = verdictOf(entries, c.id);
    const t = timingOf(entries, c.id);
    if (v) tally[v] += 1;
    if (t) {
      byTiming[t].total += 1;
      if (v) byTiming[t].scored += 1;
      if (v === "right") byTiming[t].right += 1;
    }
  }
  const scored = tally.right + tally.partly + tally.wrong;
  const b = brier(calls, entries);

  const verify = async () => {
    setBusy(true);
    setChain(await L.verifyChain());
    setBusy(false);
  };

  return (
    <>
      <section className="ax-tiles" aria-label="Scores">
        <div className="ax-tile">
          <p className="ax-tile__num">{calls.length}</p>
          <p className="ax-label">Calls</p>
        </div>
        <div className="ax-tile">
          <p className="ax-tile__num">{scored}</p>
          <p className="ax-label">Scored</p>
        </div>
        <div className="ax-tile ax-tile--early">
          <p className="ax-tile__num">{tally.right}</p>
          <p className="ax-label">Right</p>
        </div>
      </section>
      {scored === 0 && (
        <p className="ax-empty">Nothing has been scored yet, so there is no track record to show. That is the honest state.</p>
      )}

      <section className="ax-card">
        <div className="ax-card__head">
          <h2>By timing</h2>
        </div>
        <ul className="ax-list">
          {(Object.keys(byTiming) as Timing[]).map((t) => (
            <li key={t}>
              <span className={`ax-pill ax-pill--${t}`}>{TIMING_LABEL[t]}</span>
              <span className="ax-muted">
                {byTiming[t].total} call{byTiming[t].total === 1 ? "" : "s"} · {byTiming[t].scored} scored ·{" "}
                {byTiming[t].right} right
              </span>
            </li>
          ))}
        </ul>
        <p className="ax-fine">The aim is early calls that score right. A late call scoring right proves less.</p>
      </section>

      <section className="ax-card">
        <div className="ax-card__head">
          <h2>Calibration</h2>
        </div>
        <p>
          Brier score: <strong>{b.score === null ? "—" : b.score.toFixed(3)}</strong>{" "}
          <span className="ax-muted">
            from {b.n} call{b.n === 1 ? "" : "s"} with a probability and a right/wrong score
          </span>
        </p>
        <p className="ax-fine">
          0 is perfect and 0.25 is what always saying 50% earns. Set a probability on each call from the Calls tab so
          this can build up. With few calls it is mostly noise.
        </p>
      </section>

      <section className="ax-card">
        <div className="ax-card__head">
          <h2>Tamper check</h2>
        </div>
        <p className="ax-muted">
          Every ledger row is permanent and chained to the one before it by a fingerprint. This recomputes the whole
          chain from the stored rows.
        </p>
        <button type="button" className="ax-btn" disabled={busy} onClick={() => void verify()}>
          {busy ? "Checking…" : "Verify the ledger"}
        </button>
        {chain && "error" in chain && <p className="ax-alert">{chain.error}</p>}
        {chain && "ok" in chain && (
          <p className={chain.ok ? "ax-ok" : "ax-alert"} role="status">
            {chain.ok
              ? `Intact: ${chain.checked} rows verified.`
              : `Broken after ${chain.checked} rows. Something was changed outside the app.`}
            <br />
            <span className="ax-hash">Head {chain.head}</span>
          </p>
        )}
      </section>

      <section className="ax-card">
        <div className="ax-card__head">
          <h2>Evidence checks</h2>
          <span className="ax-muted">{checks.length}</span>
        </div>
        {checks.map((c) => (
          <details key={c.id}>
            <summary>{c.hunch}</summary>
            <p>
              <strong>Verdict:</strong> {c.result.verdict}
            </p>
            {c.result.assessment && (
              <ul>
                {Object.entries(c.result.assessment).map(([k, v]) => (
                  <li key={k}>
                    <strong>
                      {k.replace("_", " ")}: {v.level}.
                    </strong>{" "}
                    {v.why}
                  </li>
                ))}
              </ul>
            )}
            <p className="ax-muted">
              {fmtDate(c.at)} · {c.assessed_by}
            </p>
          </details>
        ))}
      </section>
    </>
  );
}
