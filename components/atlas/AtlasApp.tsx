"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { TIMING_LABEL, daysTo, fmtDate, nextCheckOf, pct, priceLink, timingOf, verdictOf } from "@/lib/atlas/calc";
import type { Timing } from "@/lib/atlas/types";
import CallsTab from "./CallsTab";
import PlanTab from "./PlanTab";
import PositionsTab from "./PositionsTab";
import ScoreTab from "./ScoreTab";
import { useLedger, useQuotes, type LedgerApi, type Market } from "./useLedger";

const TABS = [
  { id: "home", label: "Home" },
  { id: "calls", label: "Calls" },
  { id: "plan", label: "Plan" },
  { id: "paper", label: "Paper" },
  { id: "score", label: "Score" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function readTab(): TabId {
  const hash = window.location.hash.replace("#", "");
  return TABS.some((t) => t.id === hash) ? (hash as TabId) : "home";
}

export default function AtlasApp() {
  const L = useLedger();
  const [tab, setTab] = useState<TabId>("home");

  useEffect(() => {
    setTab(readTab());
    const onHash = () => setTab(readTab());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const symbols = useMemo(() => {
    const set = new Set<string>();
    for (const p of L.ledger.positions) {
      if (p.skip) continue;
      if (p.ticker) set.add(p.ticker);
      if (p.benchmark) set.add(p.benchmark);
    }
    for (const p of L.ledger.plans) set.add(p.ticker);
    return [...set].sort();
  }, [L.ledger.positions, L.ledger.plans]);

  const market = useQuotes(L.api, L.gate === "owner", symbols);

  if (L.gate !== "owner") return <Gate L={L} />;

  const go = (id: TabId) => {
    window.location.hash = id;
    setTab(id);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="ax">
      <header className="ax-top">
        <div>
          <p className="ax-kicker">ATLAS Ledger</p>
          <p className="ax-sub">Hypothetical paper positions. Research and learning, not investment advice.</p>
        </div>
        <button type="button" className="ax-ghost" onClick={() => void L.signOut()}>
          Sign out
        </button>
      </header>

      {L.error && <p className="ax-alert">{L.error}</p>}

      {tab === "home" && <HomeTab L={L} market={market} symbols={symbols} go={go} />}
      {tab === "calls" && <CallsTab L={L} />}
      {tab === "plan" && <PlanTab L={L} quotes={market.quotes} />}
      {tab === "paper" && <PositionsTab L={L} market={market} />}
      {tab === "score" && <ScoreTab L={L} />}

      <nav className="ax-tabs" aria-label="ATLAS sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-current={tab === t.id ? "page" : undefined} onClick={() => go(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

function HomeTab({ L, market, symbols, go }: { L: LedgerApi; market: Market; symbols: string[]; go: (t: TabId) => void }) {
  const { calls, entries, positions, fills } = L.ledger;

  const open = calls
    .filter((c) => !verdictOf(entries, c.id))
    .map((c) => ({ call: c, due: nextCheckOf(c, entries) }))
    .sort((a, b) => a.due.localeCompare(b.due));
  const next = open[0];
  const days = next ? daysTo(next.due) : null;

  const counts: Record<Timing, number> = { early: 0, between: 0, late: 0 };
  for (const c of calls) {
    const t = timingOf(entries, c.id);
    if (t) counts[t] += 1;
  }

  const unpriced = positions.filter((p) => !p.skip && !fills.some((f) => f.position_id === p.id && f.kind === "open"));

  return (
    <>
      {next && days !== null && (
        <section className="ax-hero">
          <p className="ax-label">Next check</p>
          <p className="ax-hero__num">
            {days < 0 ? `${-days}d overdue` : days === 0 ? "Today" : `${days} day${days === 1 ? "" : "s"}`}
          </p>
          <p className="ax-hero__title">
            No. {next.call.num} · {next.call.title}
          </p>
          <p className="ax-muted">
            {fmtDate(next.due)} · {next.call.check_note}
          </p>
        </section>
      )}

      <section className="ax-tiles" aria-label="Calls by timing">
        {(Object.keys(counts) as Timing[]).map((t) => (
          <div key={t} className={`ax-tile ax-tile--${t}`}>
            <p className="ax-tile__num">{counts[t]}</p>
            <p className="ax-label">{TIMING_LABEL[t]}</p>
          </div>
        ))}
      </section>

      {unpriced.length > 0 && (
        <button type="button" className="ax-nudge" onClick={() => go("paper")}>
          {unpriced.length} paper position{unpriced.length === 1 ? " has" : "s have"} no entry price yet. Log{" "}
          {unpriced.length === 1 ? "it" : "them"} →
        </button>
      )}

      <section className="ax-card">
        <div className="ax-card__head">
          <h2>Watchlist</h2>
          <span className="ax-muted">
            {market.configured === false
              ? "No quote key yet"
              : market.asOf
                ? `Updated ${new Date(market.asOf).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
                : "Loading…"}
          </span>
        </div>
        {market.configured === false && (
          <p className="ax-empty">
            Live US quotes switch on when a Finnhub key is added to this site&rsquo;s settings (FINNHUB_API_KEY). The
            links below open a price lookup in the meantime.
          </p>
        )}
        <ul className="ax-watch">
          {symbols.map((s) => {
            const q = market.quotes[s];
            return (
              <li key={s}>
                <a href={priceLink(s)} target="_blank" rel="noreferrer">
                  {s}
                </a>
                <span className="ax-num">{q ? q.price.toFixed(2) : "—"}</span>
                <span className={`ax-num ${q ? (q.pct >= 0 ? "ax-up" : "ax-down") : "ax-muted"}`}>
                  {q ? pct(q.pct, 2) : ""}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="ax-fine">Last trade via Finnhub, refreshed about once a minute. US tickers only for now.</p>
      </section>

      <section className="ax-card">
        <div className="ax-card__head">
          <h2>Coming up</h2>
        </div>
        <ul className="ax-list">
          {open.slice(0, 5).map(({ call, due }) => (
            <li key={call.id}>
              <span>
                No. {call.num} · {call.title}
              </span>
              <span className="ax-muted">{fmtDate(due)}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Gate({ L }: { L: LedgerApi }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const run = async (fn: () => Promise<string | null>) => {
    setBusy(true);
    setMessage(null);
    setMessage(await fn());
    setBusy(false);
  };

  const onSignIn = (e: FormEvent) => {
    e.preventDefault();
    void run(() => L.signIn(email, password));
  };

  const onCreate = () =>
    void run(async () => {
      if (password.length < 10) return "Use a password of at least 10 characters.";
      const res = await L.signUp(email, password);
      if (res.error) return res.error;
      return res.needsConfirm ? "Check your email and open the confirmation link, then sign in here." : null;
    });

  const onClaim = (e: FormEvent) => {
    e.preventDefault();
    void run(() => L.claim(code));
  };

  return (
    <div className="ax ax--gate">
      <p className="ax-kicker">ATLAS Ledger</p>
      {L.gate === "loading" && <p className="ax-muted">Opening the ledger…</p>}

      {L.gate === "signedout" && (
        <form className="ax-form" onSubmit={onSignIn}>
          <h1>Private ledger</h1>
          <p className="ax-muted">
            This is the working side of ATLAS. The public record is on the <a href="/things/atlas">ATLAS page</a>.
          </p>
          <label>
            Email
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <div className="ax-row">
            <button type="submit" className="ax-btn" disabled={busy}>
              Sign in
            </button>
            <button type="button" className="ax-ghost" disabled={busy || !email || !password} onClick={onCreate}>
              Create account
            </button>
          </div>
        </form>
      )}

      {L.gate === "unclaimed" && (
        <form className="ax-form" onSubmit={onClaim}>
          <h1>Claim this ledger</h1>
          <p className="ax-muted">
            You&rsquo;re signed in. Enter the one-time owner code to lock the ledger to this account. It can only be
            used once.
          </p>
          <label>
            Owner code
            <input type="text" autoComplete="off" autoCapitalize="none" required value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
          <div className="ax-row">
            <button type="submit" className="ax-btn" disabled={busy}>
              Claim
            </button>
            <button type="button" className="ax-ghost" onClick={() => void L.signOut()}>
              Sign out
            </button>
          </div>
        </form>
      )}

      {L.gate === "notowner" && (
        <div className="ax-form">
          <h1>This ledger has an owner</h1>
          <p className="ax-muted">The account you signed in with isn&rsquo;t it.</p>
          <button type="button" className="ax-ghost" onClick={() => void L.signOut()}>
            Sign out
          </button>
        </div>
      )}

      {(message ?? L.error) && <p className="ax-alert">{message ?? L.error}</p>}
    </div>
  );
}
