export function supabaseUrl(): string | null {
  const v = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return v ?? null;
}

export function supabaseAnonKey(): string | null {
  const v = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return v ?? null;
}

export function supabaseServiceKey(): string | null {
  const v = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return v ?? null;
}

export function supabaseConfigured(): boolean {
  return !!supabaseUrl() && !!supabaseAnonKey();
}

export function supabaseMissingVars(): string[] {
  const missing: string[] = [];
  if (!supabaseUrl()) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!supabaseAnonKey()) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  return missing;
}
