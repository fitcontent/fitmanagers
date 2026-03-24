"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Client, fetchClients } from "@/lib/clients";
import { getClientRiskInfo } from "@/lib/clientRisk";
import {
  getCurrentWeekSessionsByDay,
  getWeeklySessionGoal,
  setWeeklySessionGoal,
} from "@/lib/weekStats";

export default function DashboardPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [weeklyGoal, setWeeklyGoalState] = useState(10);
  const [goalDraft, setGoalDraft] = useState("10");

  useEffect(() => {
    let mounted = true;
    const g = getWeeklySessionGoal();
    setWeeklyGoalState(g);
    setGoalDraft(String(g));
    fetchClients()
      .then((data) => {
        if (mounted) setClients(data);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const { activeCount, riskCount } = useMemo(() => {
    let active = 0;
    let risk = 0;
    for (const c of clients) {
      if (getClientRiskInfo(c).isAtRisk) risk += 1;
      else active += 1;
    }
    return { activeCount: active, riskCount: risk };
  }, [clients]);

  const weekStats = useMemo(
    () => getCurrentWeekSessionsByDay(clients),
    [clients]
  );

  const maxDayCount = useMemo(
    () => Math.max(1, ...weekStats.days.map((d) => d.count)),
    [weekStats.days]
  );

  const goalProgress =
    weeklyGoal > 0
      ? Math.min(100, Math.round((weekStats.weekTotal / weeklyGoal) * 100))
      : 0;

  const applyWeeklyGoal = () => {
    const n = parseInt(goalDraft, 10);
    if (!Number.isFinite(n) || n < 1) {
      setGoalDraft(String(weeklyGoal));
      return;
    }
    setWeeklySessionGoal(n);
    setWeeklyGoalState(getWeeklySessionGoal());
  };

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500">
          Overview
        </p>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-zinc-900">
          Dashboard
        </h1>
        <p className="text-zinc-600">
          Numeri reali dai tuoi clienti e dalle sessioni (escluse quelle archiviate).
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
          <div className="text-sm font-medium text-zinc-500">Clienti attivi</div>
          <div className="mt-3 text-4xl font-extrabold tracking-tight text-zinc-900">
            {loading ? "—" : activeCount}
          </div>
          <p className="mt-2 text-sm text-zinc-500">
            In linea con la frequenza concordata (nessun segnale di abbandono).
          </p>
        </div>
        <Link
          href="/clienti-a-rischio"
          className="block rounded-2xl border border-[#FFD2C4] bg-[#FFFBF9] p-5 shadow-[0_8px_30px_rgba(255,87,34,0.08)] transition hover:brightness-[1.02]"
        >
          <div className="text-sm font-medium text-zinc-500">Clienti a rischio</div>
          <div className="mt-3 text-4xl font-extrabold tracking-tight text-[#FF5722]">
            {loading ? "—" : riskCount}
          </div>
          <p className="mt-2 text-sm text-zinc-600">
            Troppo tempo senza sessione rispetto al piano.{" "}
            <span className="font-semibold text-[#FF5722]">Apri lista →</span>
          </p>
        </Link>
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
          <div className="text-sm font-medium text-zinc-500">
            Sessioni questa settimana
          </div>
          <div className="mt-3 text-4xl font-extrabold tracking-tight text-zinc-900">
            {loading ? "—" : weekStats.weekTotal}
          </div>
          <p className="mt-2 text-sm text-zinc-500">
            {loading
              ? "…"
              : `Obiettivo: ${weeklyGoal} · ${goalProgress}% del target`}
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-zinc-900">
                Sessioni nella settimana
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500">{weekStats.weekRangeLabel}</p>
            </div>
            <span className="rounded-full bg-[#FFF3EF] px-2.5 py-1 text-xs font-semibold text-[#FF5722]">
              Totale {weekStats.weekTotal}
            </span>
          </div>

          {loading ? (
            <div className="mt-8 h-48 animate-pulse rounded-xl bg-zinc-100" />
          ) : (
            <div className="mt-6">
              <div className="flex h-52 items-end gap-1.5 sm:gap-2">
                {weekStats.days.map((d) => {
                  const h =
                    maxDayCount > 0
                      ? Math.round((d.count / maxDayCount) * 100)
                      : 0;
                  return (
                    <div
                      key={d.ymd}
                      className="flex min-w-0 flex-1 flex-col items-center gap-1"
                    >
                      <div className="flex h-44 w-full items-end justify-center">
                        <div
                          className="w-full max-w-[44px] rounded-t-lg bg-[#FF5722] transition-all"
                          style={{
                            height: `${Math.max(h, d.count > 0 ? 8 : 0)}%`,
                            minHeight: d.count > 0 ? "8px" : "0",
                          }}
                          title={`${d.count} sessioni`}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-zinc-500">
                        {d.label}
                      </span>
                      <span className="text-xs font-bold text-zinc-900">
                        {d.count}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-zinc-500">
                Conteggio da tutte le sessioni programmate o completate (non
                archiviate).
              </p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
          <h2 className="text-base font-semibold text-zinc-900">Obiettivi</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Imposta il numero di sessioni che vuoi vedere completate in media
            ogni settimana nel tuo studio.
          </p>

          <div className="mt-5 rounded-xl border border-border bg-[#FCFCFC] p-4">
            <label className="block text-xs font-medium uppercase tracking-wide text-zinc-500">
              Sessioni settimanali (obiettivo)
            </label>
            <div className="mt-2 flex flex-wrap items-end gap-2">
              <input
                type="number"
                min={1}
                max={200}
                value={goalDraft}
                onChange={(e) => setGoalDraft(e.target.value)}
                className="w-24 rounded-lg border border-border px-3 py-2 text-lg font-semibold text-zinc-900"
              />
              <button
                type="button"
                onClick={applyWeeklyGoal}
                className="rounded-lg bg-[#FF5722] px-4 py-2 text-sm font-semibold text-white hover:brightness-105"
              >
                Salva
              </button>
            </div>
            <p className="mt-2 text-xs text-zinc-500">
              Valore predefinito: 10. Salvato solo su questo dispositivo.
            </p>
          </div>

          <div className="mt-4 rounded-xl border border-dashed border-border p-4">
            <div className="text-xs font-medium text-zinc-500">
              Avanzamento settimana corrente
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-zinc-900">
                {weekStats.weekTotal} / {weeklyGoal}
              </span>
              <span className="text-zinc-500">{goalProgress}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-200">
              <div
                className="h-full rounded-full bg-[#FF5722] transition-all"
                style={{ width: `${goalProgress}%` }}
              />
            </div>
          </div>

          <div className="mt-4 space-y-2 text-sm">
            <Link
              href="/agenda"
              className="block rounded-lg border border-border px-3 py-2 font-medium text-zinc-800 hover:bg-zinc-50"
            >
              Agenda →
            </Link>
            <Link
              href="/clients"
              className="block rounded-lg border border-border px-3 py-2 font-medium text-zinc-800 hover:bg-zinc-50"
            >
              Clienti →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
