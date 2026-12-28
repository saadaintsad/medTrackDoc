// The only file that connects to Supabase.
// "server-only" makes the build fail if browser code ever imports this file.
import "server-only";
import { createClient } from "@supabase/supabase-js";

export function readSetting(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing setting ${name}. Add it to .env.local (see .env.example).`);
  }
  return value;
}

export function getSupabase() {
  return createClient(readSetting("SUPABASE_URL"), readSetting("SUPABASE_SECRET_KEY"), {
    // We use our own login, so Supabase does not need to remember a session.
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
