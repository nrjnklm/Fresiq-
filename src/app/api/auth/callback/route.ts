import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

function redirect(path: string) {
  return NextResponse.redirect(new URL(path, siteUrl));
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (!tokenHash && !code) {
    return redirect(`/login?error=missing_verification_token`);
  }

  const url = supabaseUrl();
  const key = supabaseAnonKey();
  if (!url || !key) {
    return redirect("/login?error=supabase_not_configured");
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list: { name: string; value: string; options?: Record<string, unknown> }[]) => {
        list.forEach(({ name, value, options }) => {
          try {
            cookieStore.set(name, value, options);
          } catch {
            // Cookies may be read-only in some server contexts
          }
        });
      },
    },
  });

  let error: { message: string } | null = null;

  if (tokenHash && type) {
    const { error: verifyError } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as "email",
    });
    error = verifyError;
  } else if (code) {
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    error = exchangeError;
  } else {
    error = { message: "missing_verification_token" };
  }

  if (error) {
    return redirect(`/login?error=${encodeURIComponent(error.message ?? "Invalid verification token")}`);
  }

  return redirect(next);
}
