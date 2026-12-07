import "server-only";

import { createClient } from "@supabase/supabase-js";
import { cache } from "react";

/** Deduplicate signature/user verification only within one server render. */
export const verifyServerUser = cache(async (token: string) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (url, init) => fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(5000) }) },
  });
  const { data, error } = await client.auth.getUser(token);
  return error ? null : data.user;
});
