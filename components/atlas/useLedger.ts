"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { atlasClient } from "@/lib/atlas/supabase";
import type { Ledger, Quotes } from "@/lib/atlas/types";

export type Gate = "loading" | "signedout" | "unclaimed" | "notowner" | "owner";

const EMPTY: Ledger = { calls: [], entries: [], positions: [], plans: [], fills: [], checks: [] };

const TABLES = {
  calls: "atlas_calls",
  entries: "atlas_entries",
  positions: "atlas_positions",
  plans: "atlas_plans",
  fills: "atlas_fills",
  checks: "atlas_checks",
} as const;

export type LedgerTable = (typeof TABLES)[keyof typeof TABLES];

export function useLedger() {
  const supabase = useMemo(() => atlasClient(), []);
  const [session, setSession] = useState<Session | null>(null);
  const [gate, setGate] = useState<Gate>("loading");
  const [ledger, setLedger] = useState<Ledger>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);

  const load = useCallback(async () => {
    const results = await Promise.all([
      supabase.from(TABLES.calls).select("*").order("num"),
      supabase.from(TABLES.entries).select("*").order("at"),
      supabase.from(TABLES.positions).select("*").order("id"),
      supabase.from(TABLES.plans).select("*").order("created_at", { ascending: false }),
      supabase.from(TABLES.fills).select("*").order("at"),
      supabase.from(TABLES.checks).select("*").order("at"),
    ]);
    const failed = results.find((r) => r.error);
    if (failed?.error) {
      setError(`Could not load the ledger: ${failed.error.message}`);
      return;
    }
    const [calls, entries, positions, plans, fills, checks] = results.map((r) => r.data ?? []);
    setLedger({ calls, entries, positions, plans, fills, checks } as Ledger);
    setError(null);
  }, [supabase]);

  const resolveGate = useCallback(
    async (s: Session | null) => {
      tokenRef.current = s?.access_token ?? null;
      setSession(s);
      if (!s) {
        setGate("signedout");
        setLedger(EMPTY);
        return;
      }
      const owner = await supabase.rpc("atlas_is_owner");
      if (owner.error) {
        setError(`Could not check ledger access: ${owner.error.message}`);
        setGate("signedout");
        return;
      }
      if (owner.data === true) {
        setGate("owner");
        await load();
        return;
      }
      const claimed = await supabase.rpc("atlas_owner_claimed");
      setGate(claimed.data === true ? "notowner" : "unclaimed");
    },
    [supabase, load],
  );

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) void resolveGate(data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "TOKEN_REFRESHED") {
        tokenRef.current = s?.access_token ?? null;
        return;
      }
      // Deferred: calling the client from inside its own auth callback can deadlock.
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") window.setTimeout(() => void resolveGate(s), 0);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase, resolveGate]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { error: e } = await supabase.auth.signInWithPassword({ email, password });
      return e?.message ?? null;
    },
    [supabase],
  );

  const signUp = useCallback(
    async (email: string, password: string) => {
      const { data, error: e } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/atlas` },
      });
      if (e) return { error: e.message, needsConfirm: false };
      return { error: null, needsConfirm: !data.session };
    },
    [supabase],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, [supabase]);

  const claim = useCallback(
    async (code: string) => {
      const { data, error: e } = await supabase.rpc("atlas_claim", { code: code.trim() });
      if (e) return e.message;
      if (data !== true) return "That code did not match.";
      await resolveGate(session);
      return null;
    },
    [supabase, resolveGate, session],
  );

  /** Adds one row. Ledger rows can never be edited or removed afterwards. */
  const add = useCallback(
    async (table: LedgerTable, row: Record<string, unknown>) => {
      const { error: e } = await supabase.from(table).insert(row);
      if (e) return e.message;
      await load();
      return null;
    },
    [supabase, load],
  );

  const verifyChain = useCallback(async () => {
    const { data, error: e } = await supabase.rpc("atlas_verify_chain");
    if (e) return { error: e.message } as const;
    const row = Array.isArray(data) ? data[0] : data;
    return { ok: Boolean(row?.ok), checked: Number(row?.checked ?? 0), head: String(row?.head ?? "") } as const;
  }, [supabase]);

  /** Calls one of this site's owner-only data routes. */
  const api = useCallback(async <T,>(path: string): Promise<T | null> => {
    if (!tokenRef.current) return null;
    try {
      const res = await fetch(path, { headers: { Authorization: `Bearer ${tokenRef.current}` }, cache: "no-store" });
      if (!res.ok) return null;
      return (await res.json()) as T;
    } catch {
      return null;
    }
  }, []);

  return { gate, session, ledger, error, signIn, signUp, signOut, claim, add, verifyChain, api, reload: load };
}

export type LedgerApi = ReturnType<typeof useLedger>;

/** Polls quotes once a minute while the tab is visible. */
export function useQuotes(api: LedgerApi["api"], enabled: boolean, symbols: string[]) {
  const [quotes, setQuotes] = useState<Quotes>({});
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [asOf, setAsOf] = useState<number | null>(null);
  const key = symbols.join(",");

  useEffect(() => {
    if (!enabled || !key) return;
    let stop = false;
    const pull = async () => {
      if (document.visibilityState !== "visible") return;
      const res = await api<{ configured: boolean; quotes: Quotes }>(`/api/atlas/quote?symbols=${encodeURIComponent(key)}`);
      if (stop || !res) return;
      setConfigured(res.configured);
      if (res.configured) {
        setQuotes(res.quotes);
        setAsOf(Date.now());
      }
    };
    void pull();
    const timer = window.setInterval(pull, 60_000);
    const onVisible = () => void pull();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stop = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [api, enabled, key]);

  return { quotes, configured, asOf };
}

export type Market = ReturnType<typeof useQuotes>;
