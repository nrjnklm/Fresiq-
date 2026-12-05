"use client";
import { createBrowserClient } from "@supabase/ssr";
import { supabaseConfigured, supabaseUrl, supabaseAnonKey } from "@/lib/supabase/env";

let client: ReturnType<typeof createBrowserClient> | null = null;

export function supabaseBrowser() {
  if (!supabaseConfigured()) return null;
  if (!client) {
    const url = supabaseUrl();
    const key = supabaseAnonKey();
    if (!url || !key) return null;
    client = createBrowserClient(url, key);
  }
  return client;
}

export function supabaseBrowserConfigured(): boolean {
  return supabaseConfigured();
}
