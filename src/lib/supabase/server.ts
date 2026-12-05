import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { supabaseAnonKey, supabaseConfigured, supabaseServiceKey, supabaseUrl } from "./env";

export async function supabaseServer() {
  if (!supabaseConfigured()) throw new Error("SUPABASE_NOT_CONFIGURED");
  const store = await cookies();
  return createServerClient(supabaseUrl()!, supabaseAnonKey()!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a server component: cookies are read-only there. The middleware refreshes sessions.
        }
      },
    },
  });
}

/** Bypasses RLS. Only for trusted server code (placing orders, support tickets). Never send to the browser. */
export function supabaseAdmin() {
  if (!supabaseConfigured()) throw new Error("SUPABASE_NOT_CONFIGURED");
  return createClient(supabaseUrl()!, supabaseServiceKey()!, { auth: { persistSession: false } });
}

export async function currentUser() {
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
}

function adminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS ?? "";
  return raw.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
}

/** Returns true if the current logged-in user is an admin (email in ADMIN_EMAILS). */
export async function isAdmin(): Promise<boolean> {
  const user = await currentUser();
  if (!user) return false;
  const email = (user.email ?? "").toLowerCase();
  return adminEmails().includes(email);
}
