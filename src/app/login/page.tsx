"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";

export default function LoginPage() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}

function Login() {
  const next = useSearchParams().get("next") ?? "/";
  const error = useSearchParams().get("error") ?? undefined;
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function sendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    const sb = supabaseBrowser();
    if (!sb) {
      setBusy(false);
      return setFormError("Supabase not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.");
    }
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    setBusy(false);
    if (error) return setFormError(error.message);
    setSent(true);
  }

  return (
    <div className="login-container">
      <div className="login-logo">
        <img src="/logo.svg" alt="FRESIQ" width="260" height="80" className="h-6 w-auto block" />
      </div>
      {sent ? (
        <>
          <h1 className="login-heading">Check your email</h1>
          <p className="login-subtext">We sent a sign-in link to <b className="text-ink">{email}</b>. Open it to log in.</p>
          <p className="login-subtext">The link will return you to this site automatically.</p>
          <button onClick={() => setSent(false)} className="login-button">
            Send another link
          </button>
        </>
      ) : (
        <>
          <h1 className="login-heading">Sign in to FRESIQ</h1>
          <p className="login-subtext">We will email you a sign-in link.</p>
          <form onSubmit={sendMagicLink} className="login-form">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
              aria-label="Email"
            />
            <button disabled={busy} className="login-button">
              {busy ? "Sending…" : "Send link"}
            </button>
          </form>
          {error && <p className="login-error">{error}</p>}
          {formError && <p className="login-error">{formError}</p>}
        </>
      )}
    </div>
  );
}
