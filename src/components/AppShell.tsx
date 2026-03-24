"use client";

import { useEffect, useState } from "react";
import { Session } from "@supabase/supabase-js";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabase/client";

function AuthScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) throw signInError;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore autenticazione");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-[0_8px_30px_rgba(17,24,39,0.06)]">
        <h1 className="text-2xl font-bold text-zinc-900">Accedi a FitManagers</h1>
        <p className="mt-3 rounded-xl border border-[#FFD2C4] bg-[#FFF8F5] px-3 py-2.5 text-sm leading-relaxed text-zinc-700">
          Accesso su invito. Contattaci per richiedere l&apos;accesso.
        </p>
        <p className="mt-3 text-sm text-zinc-500">
          Usa le credenziali che ti sono state comunicate.
        </p>

        <form onSubmit={submit} className="mt-5 space-y-3">
          <input
            type="email"
            placeholder="Email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
          />
          <input
            type="password"
            placeholder="Password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
          />
          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#FF5722] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {loading ? "Attendi..." : "Accedi"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session ?? null);
        setLoading(false);
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-zinc-600">
        Caricamento...
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-auto pt-14 md:pt-8 px-4 md:px-8 pb-10">
        <div className="w-full max-w-7xl mx-auto">{children}</div>
      </div>
    </div>
  );
}

