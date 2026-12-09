import { createClient } from "@supabase/supabase-js";
import { ATLAS_SUPABASE_KEY, ATLAS_SUPABASE_URL } from "./supabase";

/**
 * Market data keys are licensed for personal use, so every data route answers
 * only the ledger owner. The browser sends its session token; the database
 * decides whether that session is the owner.
 */
export async function isOwnerRequest(request: Request): Promise<boolean> {
  const header = request.headers.get("authorization") ?? "";
  if (!header.toLowerCase().startsWith("bearer ")) return false;
  const supabase = createClient(ATLAS_SUPABASE_URL, ATLAS_SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: header } },
  });
  const { data, error } = await supabase.rpc("atlas_is_owner");
  return !error && data === true;
}

const SYMBOL = /^[A-Z][A-Z0-9.\-]{0,9}$/;

export function cleanSymbols(raw: string | null, max = 20): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const s = part.trim().toUpperCase();
    if (SYMBOL.test(s)) seen.add(s);
    if (seen.size >= max) break;
  }
  return [...seen];
}

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}
