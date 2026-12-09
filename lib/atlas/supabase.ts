import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// The project URL and publishable key are designed to be public: every table is
// locked by row-level security to the single ledger owner.
export const ATLAS_SUPABASE_URL =
  process.env.NEXT_PUBLIC_ATLAS_SUPABASE_URL ?? "https://phqxamdpmezpcftdvkfb.supabase.co";
export const ATLAS_SUPABASE_KEY =
  process.env.NEXT_PUBLIC_ATLAS_SUPABASE_KEY ?? "sb_publishable_VBFa2OWTj5Y5WOK_OYQ_ug_tlJzBLlE";

let browserClient: SupabaseClient | null = null;

/** Browser client. Keeps the session in this browser's storage. */
export function atlasClient(): SupabaseClient {
  if (!browserClient) {
    browserClient = createClient(ATLAS_SUPABASE_URL, ATLAS_SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: "atlas-ledger-auth" },
    });
  }
  return browserClient;
}
