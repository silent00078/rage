import { createClient } from "@supabase/supabase-js";
import { config } from "./config";

// Server-side client with service role (bypasses RLS for admin ops)
export function getServiceClient() {
  return createClient(config.supabaseUrl, config.supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Browser / public client
export function getAnonClient() {
  return createClient(config.supabaseUrl, config.supabaseAnonKey);
}
