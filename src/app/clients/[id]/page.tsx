"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ExerciseNameAutocomplete } from "@/components/ExerciseNameAutocomplete";
import {
  addClientProgressEntry,
  addSession,
  addWorkoutHistory,
  Client,
  ClientProgressEntry,
  ClientProgressMeasures,
  deleteClientProgressEntry,
  fetchClientProgress,
  fetchWorkoutCard,
  fetchWorkoutHistory,
  fetchWorkoutTemplates,
  fitnessGoalLabel,
  newWorkoutTableRowId,
  PaymentStatus,
  SessionRecord,
  saveWorkoutCard,
  fetchClients,
  formatDateDisplay,
  updateClient,
  uniqueExerciseNamesFromTemplates,
  WorkoutExercise,
  WorkoutHistoryEntry,
  WorkoutTemplate,
} from "@/lib/clients";
import { formatTelefonoDisplay, getTelHref } from "@/lib/phone";

const PROGRESS_MEASURE_FIELDS: {
  key: keyof ClientProgressMeasures;
  label: string;
}[] = [
  { key: "petto", label: "Petto / torace (cm)" },
  { key: "vita", label: "Vita (cm)" },
  { key: "fianchi", label: "Fianchi (cm)" },
  { key: "braccioDx", label: "Braccio destro (cm)" },
  { key: "braccioSx", label: "Braccio sinistro (cm)" },
  { key: "cosciaDx", label: "Coscia destra (cm)" },
  { key: "cosciaSx", label: "Coscia sinistra (cm)" },
];

type WorkoutRow = WorkoutExercise & { rowId: string };

const emptyWorkoutRow = (): WorkoutRow => ({
  rowId: newWorkoutTableRowId(),
  nome: "",
  serie: "",
  ripetizioni: "",
  carico: "",
});

const withWorkoutRowIds = (exercises: WorkoutExercise[]): WorkoutRow[] =>
  exercises.map((e) => ({ ...e, rowId: newWorkoutTableRowId() }));

const workoutRowsToPayload = (rows: WorkoutRow[]): WorkoutExercise[] =>
  rows.map(({ rowId: _r, ...rest }) => rest);

function paymentStatusClass(status: PaymentStatus) {
  if (status === "pagato") return "bg-emerald-100 text-emerald-700";
  if (status === "in ritardo") return "bg-red-100 text-red-700";
  return "bg-amber-100 text-amber-700";
}

function paymentStatusLabel(status: PaymentStatus) {
  if (status === "pagato") return "Pagato";
  if (status === "in ritardo") return "In ritardo";
  return "Da rinnovare";
}

export default function ClientDetailPage() {
  const params = useParams<{ id: string }>();
  const [clients, setClients] = useState<Client[]>([]);
  const [nowMs] = useState(() => Date.now());
  const [sessionForm, setSessionForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    time: "18:00",
    note: "",
  });
  const [workoutExercises, setWorkoutExercises] = useState<WorkoutRow[]>([]);
  const [workoutNotes, setWorkoutNotes] = useState("");
  const [workoutCardId, setWorkoutCardId] = useState<string | null>(null);
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutHistoryEntry[]>([]);
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [selectedTemplateName, setSelectedTemplateName] = useState("");
  const [progressEntries, setProgressEntries] = useState<ClientProgressEntry[]>(
    []
  );
  const [progressError, setProgressError] = useState<string | null>(null);
  const [progressForm, setProgressForm] = useState({
    entryDate: "",
    linkedSessionId: "",
    weight: "",
    note: "",
    photoUrl: "",
    petto: "",
    vita: "",
    fianchi: "",
    braccioDx: "",
    braccioSx: "",
    cosciaDx: "",
    cosciaSx: "",
  });

  useEffect(() => {
    let mounted = true;
    fetchClients().then((data) => {
      if (mounted) setClients(data);
    });
    fetchWorkoutTemplates().then((data) => {
      if (mounted) {
        setTemplates(data);
        if (data.length > 0) setSelectedTemplateName(data[0].nome);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const client = useMemo(
    () => clients.find((c) => c.id === params.id),
    [clients, params.id]
  );

  const exerciseNameSuggestions = useMemo(() => {
    const names = new Set(uniqueExerciseNamesFromTemplates(templates));
    for (const ex of workoutExercises) {
      const n = ex.nome.trim();
      if (n) names.add(n);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b, "it"));
  }, [templates, workoutExercises]);

  useEffect(() => {
    if (!client) return;
    fetchWorkoutCard(client.id).then((card) => {
      if (!card) {
        setWorkoutExercises([]);
        setWorkoutNotes("");
        setWorkoutCardId(null);
        setWorkoutHistory([]);
        return;
      }
      setWorkoutExercises(
        card.exercises.length ? withWorkoutRowIds(card.exercises) : []
      );
      setWorkoutNotes(card.ptNotes);
      setWorkoutCardId(card.id);
      fetchWorkoutHistory(card.id).then(setWorkoutHistory);
    });
  }, [client]);

  const monthSessionSummary = useMemo(() => {
    if (!client) {
      return { completed: 0, target: 0 };
    }

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const completedThisMonth = client.sessions.filter((s) => {
      const d = new Date(`${s.date}T${s.time ?? "00:00"}`);
      const isCompleted = (s.status ?? "completed") === "completed";
      return (
        isCompleted &&
        d.getMonth() === currentMonth &&
        d.getFullYear() === currentYear &&
        d <= now
      );
    }).length;

    // Target mensile semplice: 4 settimane x frequenza concordata
    const targetThisMonth = client.weeklyFrequency * 4;
    return { completed: completedThisMonth, target: targetThisMonth };
  }, [client]);

  const sortedSessions = useMemo(() => {
    if (!client) return [] as SessionRecord[];
    return [...client.sessions].sort((a, b) => {
      const aDate = new Date(`${a.date}T${a.time ?? "00:00"}`).getTime();
      const bDate = new Date(`${b.date}T${b.time ?? "00:00"}`).getTime();
      return bDate - aDate;
    });
  }, [client]);

  const upcomingSessions = useMemo(() => {
    return sortedSessions.filter((s) => {
      const d = new Date(`${s.date}T${s.time ?? "00:00"}`).getTime();
      return (s.status ?? "completed") === "scheduled" || d > nowMs;
    });
  }, [sortedSessions, nowMs]);

  const pastSessions = useMemo(() => {
    return sortedSessions.filter((s) => {
      const d = new Date(`${s.date}T${s.time ?? "00:00"}`).getTime();
      return (s.status ?? "completed") === "completed" && d <= nowMs;
    });
  }, [sortedSessions, nowMs]);

  const addSessionSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!client) return;

    const sessionDateTime = new Date(`${sessionForm.date}T${sessionForm.time}`);
    const isFuture = sessionDateTime.getTime() > Date.now();

    const newSession: SessionRecord = {
      id: `s-${client.id}-${Date.now()}`,
      date: sessionForm.date,
      time: sessionForm.time,
      note: sessionForm.note.trim(),
      status: isFuture ? "scheduled" : "completed",
      focus: isFuture ? "Appuntamento programmato" : "Sessione completata",
      notes: sessionForm.note.trim() || "Nessuna nota.",
    };

    await addSession(client.id, newSession);
    if (
      !isFuture &&
      (!client.lastSessionDate || sessionForm.date > client.lastSessionDate)
    ) {
      await updateClient(client.id, { lastSessionDate: sessionForm.date });
    }
    const refreshed = await fetchClients();
    setClients(refreshed);
    setSessionForm({
      date: new Date().toISOString().slice(0, 10),
      time: "18:00",
      note: "",
    });
  };

  const addExerciseRow = () => {
    setWorkoutExercises((prev) => [...prev, emptyWorkoutRow()]);
  };

  const applyTemplate = () => {
    const template = templates.find((t) => t.nome === selectedTemplateName);
    if (!template) return;
    setWorkoutExercises(withWorkoutRowIds(template.exercises));
    setWorkoutNotes(template.note ?? "");
  };

  const assignTemplateByName = async () => {
    if (!client) return;
    const template = templates.find((t) => t.nome === selectedTemplateName);
    if (!template) return;
    const copied = template.exercises.map((e) => ({ ...e }));
    const saved = await saveWorkoutCard({
      clientId: client.id,
      exercises: copied,
      ptNotes: template.note ?? "",
    });
    await addWorkoutHistory({
      cardId: saved.id,
      action: `Assegnata scheda template: ${template.nome}`,
      snapshot: { exercises: copied, ptNotes: template.note ?? "" },
    });
    setWorkoutCardId(saved.id);
    setWorkoutExercises(withWorkoutRowIds(copied));
    setWorkoutNotes(template.note ?? "");
    setWorkoutHistory(await fetchWorkoutHistory(saved.id));
  };

  const newCustomWorkout = () => {
    setWorkoutExercises([emptyWorkoutRow()]);
    setWorkoutNotes("");
  };

  const updateExercise = (
    idx: number,
    key: keyof WorkoutExercise,
    value: string
  ) => {
    setWorkoutExercises((prev) =>
      prev.map((ex, i) => (i === idx ? { ...ex, [key]: value } : ex))
    );
  };

  const saveWorkout = async () => {
    if (!client) return;
    const sanitized = workoutRowsToPayload(
      workoutExercises.filter((e) => e.nome.trim() !== "")
    );
    const saved = await saveWorkoutCard({
      clientId: client.id,
      exercises: sanitized,
      ptNotes: workoutNotes,
    });
    await addWorkoutHistory({
      cardId: saved.id,
      action: "Modifica scheda",
      snapshot: { exercises: sanitized, ptNotes: workoutNotes },
    });
    setWorkoutCardId(saved.id);
    setWorkoutHistory(await fetchWorkoutHistory(saved.id));
  };

  const duplicateWorkout = async () => {
    if (!client || !workoutCardId) return;
    const duplicated = workoutRowsToPayload(workoutExercises).map((e) => ({
      ...e,
    }));
    const saved = await saveWorkoutCard({
      clientId: client.id,
      exercises: duplicated,
      ptNotes: workoutNotes,
    });
    await addWorkoutHistory({
      cardId: saved.id,
      action: "Duplicata scheda attuale",
      snapshot: { exercises: duplicated, ptNotes: workoutNotes },
    });
    setWorkoutHistory(await fetchWorkoutHistory(saved.id));
  };

  const submitProgressEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    setProgressError(null);
    const measures: ClientProgressMeasures = {};
    for (const { key } of PROGRESS_MEASURE_FIELDS) {
      const v = progressForm[key]?.trim();
      if (v) measures[key] = v;
    }
    try {
      await addClientProgressEntry({
        clientId: client.id,
        entryDate: progressForm.entryDate,
        linkedSessionId: progressForm.linkedSessionId || null,
        weight: progressForm.weight,
        measures,
        photoUrl: progressForm.photoUrl,
        note: progressForm.note,
      });
      setProgressEntries(await fetchClientProgress(client.id));
      setProgressForm({
        entryDate: "",
        linkedSessionId: "",
        weight: "",
        note: "",
        photoUrl: "",
        petto: "",
        vita: "",
        fianchi: "",
        braccioDx: "",
        braccioSx: "",
        cosciaDx: "",
        cosciaSx: "",
      });
    } catch (err) {
      setProgressError(
        err instanceof Error ? err.message : "Impossibile salvare il rilevamento."
      );
    }
  };

  const removeProgressEntry = async (entryId: string) => {
    if (!window.confirm("Eliminare questo rilevamento?")) return;
    await deleteClientProgressEntry(entryId);
    if (client) setProgressEntries(await fetchClientProgress(client.id));
  };

  const linkedSessionLabel = (sessionId: string) => {
    const s = client?.sessions.find((x) => x.id === sessionId);
    if (!s) return "Sessione";
    return `${formatDateDisplay(s.date)} ${s.time ?? ""}`.trim();
  };

  if (!client) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-zinc-900">Cliente non trovato</h1>
        <p className="text-zinc-600">
          Il cliente richiesto non esiste o e stato eliminato.
        </p>
        <Link
          href="/clients"
          className="inline-flex rounded-lg border border-border bg-white px-3 py-2 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
        >
          Torna alla lista clienti
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500">
          Cliente
        </p>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-zinc-900">
          {client.nome} {client.cognome}
        </h1>
        <p className="text-zinc-600">
          Storico completo delle sessioni e dei pagamenti.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
          <div className="text-sm text-zinc-500">Obiettivi</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {client.obiettivo.map((g) => (
              <span
                key={g}
                className="inline-flex rounded-full bg-zinc-100 px-2.5 py-1 text-sm font-semibold capitalize text-zinc-800"
              >
                {fitnessGoalLabel(g)}
              </span>
            ))}
          </div>
          <div className="mt-1 text-sm text-zinc-500">Frequenza: {client.weeklyFrequency}x/settimana</div>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
          <div className="text-sm text-zinc-500">Stato pagamento</div>
          <div className="mt-2">
            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-sm font-semibold ${paymentStatusClass(client.paymentStatus)}`}
            >
              {paymentStatusLabel(client.paymentStatus)}
            </span>
          </div>
          <div className="mt-1 text-sm text-zinc-500">Tipo: {client.paymentType}</div>
        </div>
        <div className="rounded-2xl border border-[#FFD2C4] bg-[#FFF8F5] p-5 shadow-[0_8px_30px_rgba(255,87,34,0.12)]">
          <div className="text-sm text-zinc-500">Sessioni nel mese</div>
          <div className="mt-2 text-2xl font-bold text-[#FF5722]">
            {monthSessionSummary.completed}/{monthSessionSummary.target}
          </div>
          <div className="mt-1 text-sm text-zinc-600">sessioni questo mese</div>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
          <div className="text-sm text-zinc-500">Telefono</div>
          {client.telefono.trim() && formatTelefonoDisplay(client.telefono) ? (
            <a
              href={getTelHref(client.telefono)}
              className="mt-2 block text-lg font-semibold text-zinc-900 hover:text-[#FF5722]"
            >
              {formatTelefonoDisplay(client.telefono)}
            </a>
          ) : (
            <p className="mt-2 text-sm text-zinc-500">
              Non impostato — aggiungilo da Clienti → Modifica dati.
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
          <h2 className="text-base font-semibold text-zinc-900">
            Sessioni
          </h2>

          <form onSubmit={addSessionSubmit} className="mt-4 rounded-xl border border-border p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1">
                <span className="text-xs font-medium text-zinc-600">Data</span>
                <input
                  type="date"
                  value={sessionForm.date}
                  onChange={(e) =>
                    setSessionForm((prev) => ({ ...prev, date: e.target.value }))
                  }
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none ring-[#FF5722] focus:ring-2"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-zinc-600">Orario</span>
                <input
                  type="time"
                  value={sessionForm.time}
                  onChange={(e) =>
                    setSessionForm((prev) => ({ ...prev, time: e.target.value }))
                  }
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none ring-[#FF5722] focus:ring-2"
                />
              </label>
              <label className="space-y-1 sm:col-span-1">
                <span className="text-xs font-medium text-zinc-600">
                  Nota (opzionale)
                </span>
                <input
                  value={sessionForm.note}
                  onChange={(e) =>
                    setSessionForm((prev) => ({ ...prev, note: e.target.value }))
                  }
                  placeholder="Es. focus gambe"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none ring-[#FF5722] focus:ring-2"
                />
              </label>
            </div>
            <button
              type="submit"
              className="mt-3 rounded-lg bg-[#FF5722] px-3.5 py-2 text-sm font-semibold text-white hover:brightness-105"
            >
              Aggiungi sessione
            </button>
          </form>

          <div className="mt-4">
            <h3 className="text-sm font-semibold text-zinc-900">Appuntamenti futuri</h3>
            {upcomingSessions.length === 0 ? (
              <div className="mt-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm text-zinc-500">
                Nessun appuntamento futuro.
              </div>
            ) : (
              <div className="mt-2 space-y-2">
                {upcomingSessions.map((session) => (
                  <div
                    key={session.id}
                    className="rounded-lg border border-border bg-[#FFF8F5] px-3 py-2"
                  >
                    <div className="text-sm font-semibold text-zinc-900">
                      {formatDateDisplay(session.date)} {session.time ?? "--:--"}
                    </div>
                    <div className="text-xs text-zinc-600">
                      {session.note || session.notes || "Nessuna nota"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 overflow-x-auto">
            <h3 className="mb-2 text-sm font-semibold text-zinc-900">
              Storico sessioni passate (ordine cronologico)
            </h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-zinc-500">
                  <th className="px-2 py-2 font-medium">Data</th>
                  <th className="px-2 py-2 font-medium">Orario</th>
                  <th className="px-2 py-2 font-medium">Focus</th>
                  <th className="px-2 py-2 font-medium">Nota</th>
                </tr>
              </thead>
              <tbody>
                {pastSessions.map((session) => (
                  <tr key={session.id} className="border-t border-zinc-100">
                    <td className="px-2 py-3 text-zinc-700">
                      {formatDateDisplay(session.date)}
                    </td>
                    <td className="px-2 py-3 text-zinc-700">
                      {session.time ?? "--:--"}
                    </td>
                    <td className="px-2 py-3 font-medium text-zinc-900">
                      {session.focus}
                    </td>
                    <td className="px-2 py-3 text-zinc-600">
                      {session.note || session.notes || "Nessuna nota"}
                    </td>
                  </tr>
                ))}
                {pastSessions.length === 0 ? (
                  <tr className="border-t border-zinc-100">
                    <td className="px-2 py-4 text-zinc-500" colSpan={4}>
                      Nessuna sessione completata.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
          <h2 className="text-base font-semibold text-zinc-900">
            Storico pagamenti
          </h2>
          <div className="mt-4 space-y-2 text-sm">
            {client.payments.map((payment) => (
              <div
                key={payment.id}
                className="rounded-xl border border-border px-3 py-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-zinc-900">
                    EUR {payment.amount}
                  </div>
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${paymentStatusClass(payment.status)}`}
                  >
                    {paymentStatusLabel(payment.status)}
                  </span>
                </div>
                <div className="mt-1 text-xs text-zinc-500">
                  {formatDateDisplay(payment.date)} - {payment.type}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
        <h2 className="text-base font-semibold text-zinc-900">
          Tracking e progressi
        </h2>
        <p className="mt-1 text-sm text-zinc-600">
          Registra peso, misure, foto e collegamenti alle sessioni passate. Tutti
          i campi sono facoltativi, ma per salvare un rilevamento serve almeno un
          dato compilato.
        </p>

        <form
          onSubmit={submitProgressEntry}
          className="mt-4 space-y-4 rounded-xl border border-border bg-[#FCFCFC] p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1">
              <span className="text-xs font-medium text-zinc-600">
                Data rilevazione
              </span>
              <input
                type="date"
                value={progressForm.entryDate}
                onChange={(e) =>
                  setProgressForm((p) => ({ ...p, entryDate: e.target.value }))
                }
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-zinc-600">
                Sessione passata (opzionale)
              </span>
              <select
                value={progressForm.linkedSessionId}
                onChange={(e) =>
                  setProgressForm((p) => ({
                    ...p,
                    linkedSessionId: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
              >
                <option value="">Nessuna — non collegare</option>
                {pastSessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatDateDisplay(s.date)} {s.time ?? ""} —{" "}
                    {s.focus || "Sessione"}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-medium text-zinc-600">
                Peso (kg)
              </span>
              <input
                value={progressForm.weight}
                onChange={(e) =>
                  setProgressForm((p) => ({ ...p, weight: e.target.value }))
                }
                placeholder="Es. 72,5"
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-zinc-600">
                Foto (URL)
              </span>
              <input
                value={progressForm.photoUrl}
                onChange={(e) =>
                  setProgressForm((p) => ({ ...p, photoUrl: e.target.value }))
                }
                placeholder="https://..."
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Misure (cm, opzionali)
            </p>
            <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {PROGRESS_MEASURE_FIELDS.map(({ key, label }) => (
                <label key={key} className="space-y-1">
                  <span className="text-xs font-medium text-zinc-600">
                    {label}
                  </span>
                  <input
                    value={progressForm[key]}
                    onChange={(e) =>
                      setProgressForm((p) => ({
                        ...p,
                        [key]: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                  />
                </label>
              ))}
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-zinc-600">Note</span>
            <textarea
              value={progressForm.note}
              onChange={(e) =>
                setProgressForm((p) => ({ ...p, note: e.target.value }))
              }
              rows={2}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm"
            />
          </label>

          {progressError ? (
            <p className="text-sm font-medium text-red-600" role="alert">
              {progressError}
            </p>
          ) : null}

          <button
            type="submit"
            className="rounded-lg bg-[#FF5722] px-4 py-2 text-sm font-semibold text-white"
          >
            Aggiungi rilevamento
          </button>
        </form>

        <div className="mt-6 space-y-3">
          <h3 className="text-sm font-semibold text-zinc-900">Storico</h3>
          {progressEntries.length === 0 ? (
            <p className="text-sm text-zinc-500">
              Nessun rilevamento ancora. Aggiungi il primo sopra.
            </p>
          ) : (
            <ul className="space-y-3">
              {progressEntries.map((entry) => (
                <li
                  key={entry.id}
                  className="rounded-xl border border-border bg-white p-4 text-sm shadow-[0_4px_14px_rgba(17,24,39,0.04)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 text-zinc-700">
                      <div className="font-semibold text-zinc-900">
                        {entry.entryDate
                          ? formatDateDisplay(entry.entryDate)
                          : "Senza data"}{" "}
                        <span className="font-normal text-zinc-500">
                          ·{" "}
                          {new Date(entry.createdAt).toLocaleString("it-IT", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </span>
                      </div>
                      {entry.linkedSessionId ? (
                        <div>
                          Sessione: {linkedSessionLabel(entry.linkedSessionId)}
                        </div>
                      ) : null}
                      {entry.weight.trim() ? (
                        <div>Peso: {entry.weight} kg</div>
                      ) : null}
                      {Object.entries(entry.measures).some(([, v]) =>
                        String(v).trim()
                      ) ? (
                        <dl className="mt-2 grid gap-1 sm:grid-cols-2">
                          {PROGRESS_MEASURE_FIELDS.map(({ key, label }) => {
                            const v = entry.measures[key];
                            if (!v?.trim()) return null;
                            return (
                              <div key={key} className="flex gap-2">
                                <dt className="text-zinc-500">{label}</dt>
                                <dd className="font-medium">{v} cm</dd>
                              </div>
                            );
                          })}
                        </dl>
                      ) : null}
                      {entry.note.trim() ? (
                        <p className="mt-2 text-zinc-600">{entry.note}</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeProgressEntry(entry.id)}
                      className="shrink-0 rounded-lg border border-red-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Elimina
                    </button>
                  </div>
                  {entry.photoUrl.trim() ? (
                    <div className="mt-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={entry.photoUrl}
                        alt="Progresso cliente"
                        className="max-h-48 max-w-full rounded-lg border border-border object-contain"
                      />
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h2 className="text-base font-semibold text-zinc-900">Scheda allenamento</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={duplicateWorkout}
              disabled={!workoutCardId}
              className="rounded-lg border border-border bg-white px-3 py-2 text-sm font-semibold text-zinc-700 disabled:opacity-50"
            >
              Duplica scheda
            </button>
            <button
              type="button"
              onClick={saveWorkout}
              className="rounded-lg bg-[#FF5722] px-3 py-2 text-sm font-semibold text-white"
            >
              Salva scheda
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-border p-4">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:flex-wrap">
            <select
              value={selectedTemplateName}
              onChange={(e) => setSelectedTemplateName(e.target.value)}
              className="rounded-lg border border-border px-3 py-2 text-sm"
            >
              {templates.map((t) => (
                <option key={t.id} value={t.nome}>
                  {t.nome}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={applyTemplate}
              className="rounded-lg border border-border bg-white px-3 py-2 text-sm font-semibold text-zinc-700"
            >
              Usa template
            </button>
            <button
              type="button"
              onClick={assignTemplateByName}
              className="rounded-lg border border-border bg-white px-3 py-2 text-sm font-semibold text-zinc-700"
            >
              Assegna al cliente
            </button>
            <button
              type="button"
              onClick={newCustomWorkout}
              className="rounded-lg border border-border bg-white px-3 py-2 text-sm font-semibold text-zinc-700"
            >
              Nuova personalizzata
            </button>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-zinc-500">
                  <th className="px-2 py-2 font-medium">Esercizio</th>
                  <th className="px-2 py-2 font-medium">Serie</th>
                  <th className="px-2 py-2 font-medium">Ripetizioni</th>
                  <th className="px-2 py-2 font-medium">Carico</th>
                </tr>
              </thead>
              <tbody>
                {workoutExercises.map((ex, idx) => (
                  <tr key={ex.rowId} className="border-t border-zinc-100">
                    <td className="px-2 py-2">
                      <ExerciseNameAutocomplete
                        value={ex.nome}
                        onChange={(v) => updateExercise(idx, "nome", v)}
                        suggestions={exerciseNameSuggestions}
                        className="w-full rounded-lg border border-border px-2 py-1.5"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        value={ex.serie}
                        onChange={(e) => updateExercise(idx, "serie", e.target.value)}
                        className="w-full rounded-lg border border-border px-2 py-1.5"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        value={ex.ripetizioni}
                        onChange={(e) =>
                          updateExercise(idx, "ripetizioni", e.target.value)
                        }
                        className="w-full rounded-lg border border-border px-2 py-1.5"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        value={ex.carico}
                        onChange={(e) => updateExercise(idx, "carico", e.target.value)}
                        className="w-full rounded-lg border border-border px-2 py-1.5"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={addExerciseRow}
            className="mt-3 rounded-lg border border-border bg-white px-3 py-2 text-sm font-semibold text-zinc-700"
          >
            Aggiungi esercizio
          </button>

          <label className="mt-4 block space-y-1">
            <span className="text-sm font-medium text-zinc-700">Note PT</span>
            <textarea
              value={workoutNotes}
              onChange={(e) => setWorkoutNotes(e.target.value)}
              className="min-h-24 w-full rounded-lg border border-border px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="mt-4 rounded-xl border border-border p-4">
          <h3 className="text-sm font-semibold text-zinc-900">Storico modifiche</h3>
          <div className="mt-2 space-y-2">
            {workoutHistory.length === 0 ? (
              <div className="text-sm text-zinc-500">Nessuna modifica registrata.</div>
            ) : (
              workoutHistory.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-lg border border-zinc-100 px-3 py-2 text-sm text-zinc-700"
                >
                  <span className="font-semibold">{entry.action}</span> -{" "}
                  {new Date(entry.changedAt).toLocaleDateString("it-IT")}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

