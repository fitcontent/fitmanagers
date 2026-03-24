"use client";

import { useEffect, useMemo, useState } from "react";
import { ExerciseNameAutocomplete } from "@/components/ExerciseNameAutocomplete";
import {
  WorkoutExercise,
  WorkoutTemplate,
  createWorkoutTemplate,
  deleteWorkoutTemplate,
  fetchWorkoutTemplates,
  isWorkoutTemplateNomeTaken,
  newWorkoutTableRowId,
  suggestDuplicateWorkoutTemplateNome,
  uniqueExerciseNamesFromTemplates,
  updateWorkoutTemplate,
} from "@/lib/clients";

type TemplateRow = WorkoutExercise & { rowId: string };

type TemplateForm = {
  nome: string;
  note: string;
  exercises: TemplateRow[];
};

const emptyRow = (): TemplateRow => ({
  rowId: newWorkoutTableRowId(),
  nome: "",
  serie: "",
  ripetizioni: "",
  carico: "",
});

const emptyForm = (): TemplateForm => ({
  nome: "",
  note: "",
  exercises: [emptyRow()],
});

const withRowIds = (exercises: WorkoutExercise[]): TemplateRow[] =>
  exercises.length
    ? exercises.map((e) => ({ ...e, rowId: newWorkoutTableRowId() }))
    : [emptyRow()];

const stripRowIds = (rows: TemplateRow[]): WorkoutExercise[] =>
  rows.map(({ rowId: _rid, ...rest }) => rest);

export default function SchedePage() {
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<TemplateForm>(emptyForm);
  const [nomeError, setNomeError] = useState<string | null>(null);

  useEffect(() => {
    fetchWorkoutTemplates().then(setTemplates);
  }, []);

  const exerciseSuggestions = useMemo(
    () => uniqueExerciseNamesFromTemplates(templates),
    [templates]
  );

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedId) ?? null,
    [templates, selectedId]
  );

  const startCreate = () => {
    setSelectedId(null);
    setNomeError(null);
    setForm(emptyForm());
  };

  const duplicateFrom = (source: WorkoutTemplate) => {
    setNomeError(null);
    setSelectedId(null);
    setForm({
      nome: suggestDuplicateWorkoutTemplateNome(templates, source.nome),
      note: source.note,
      exercises: withRowIds(source.exercises.map((e) => ({ ...e }))),
    });
  };

  const handleDelete = async (t: WorkoutTemplate) => {
    const ok = window.confirm(
      `Eliminare la scheda «${t.nome}»? L’azione non può essere annullata.`
    );
    if (!ok) return;
    await deleteWorkoutTemplate(t.id);
    const refreshed = await fetchWorkoutTemplates();
    setTemplates(refreshed);
    if (selectedId === t.id) startCreate();
  };

  const startEdit = (template: WorkoutTemplate) => {
    setNomeError(null);
    setSelectedId(template.id);
    setForm({
      nome: template.nome,
      note: template.note,
      exercises: withRowIds(template.exercises),
    });
  };

  const addExerciseRow = () => {
    setForm((prev) => ({
      ...prev,
      exercises: [...prev.exercises, emptyRow()],
    }));
  };

  const updateExercise = (
    idx: number,
    key: keyof WorkoutExercise,
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      exercises: prev.exercises.map((e, i) =>
        i === idx ? { ...e, [key]: value } : e
      ),
    }));
  };

  const saveTemplate = async () => {
    const sanitized = stripRowIds(
      form.exercises.filter((e) => e.nome.trim() !== "")
    );
    const trimmedNome = form.nome.trim();
    if (!trimmedNome) return;

    if (isWorkoutTemplateNomeTaken(templates, trimmedNome, selectedId)) {
      setNomeError(
        "Questo nome è già usato da un'altra scheda. Scegline uno diverso."
      );
      return;
    }
    setNomeError(null);

    if (selectedId) {
      await updateWorkoutTemplate(selectedId, {
        nome: trimmedNome,
        note: form.note.trim(),
        exercises: sanitized,
      });
    } else {
      await createWorkoutTemplate({
        nome: trimmedNome,
        note: form.note.trim(),
        exercises: sanitized,
      });
    }
    setTemplates(await fetchWorkoutTemplates());
    startCreate();
  };

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500">
          Libreria
        </p>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-zinc-900">
          Schede
        </h1>
        <p className="text-zinc-600">
          Crea e gestisci template di allenamento da assegnare ai clienti.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1.6fr]">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-zinc-900">Template esistenti</h2>
            <button
              type="button"
              onClick={startCreate}
              className="rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-semibold text-zinc-700"
            >
              Nuova
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {templates.map((t) => (
              <div
                key={t.id}
                className="flex items-stretch gap-0 overflow-hidden rounded-xl border border-border bg-white"
              >
                <button
                  type="button"
                  onClick={() => startEdit(t)}
                  className="min-w-0 flex-1 px-3 py-2 text-left hover:bg-zinc-50"
                >
                  <div className="truncate text-sm font-semibold text-zinc-900">
                    {t.nome}
                  </div>
                  <div className="text-xs text-zinc-500">
                    {t.exercises.length} esercizi
                  </div>
                </button>
                <div className="flex shrink-0 flex-col justify-center gap-0.5 border-l border-border py-1 pr-1.5 pl-1">
                  <button
                    type="button"
                    onClick={() => duplicateFrom(t)}
                    className="rounded-md px-2 py-1 text-left text-xs font-semibold text-[#FF5722] hover:bg-[#FFF5F2]"
                  >
                    Duplica
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(t)}
                    className="rounded-md px-2 py-1 text-left text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    Elimina
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <h2 className="text-base font-semibold text-zinc-900">
              {selectedId ? "Modifica template" : "Nuovo template"}
            </h2>
            {selectedTemplate ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => duplicateFrom(selectedTemplate)}
                  className="rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
                >
                  Duplica e modifica
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(selectedTemplate)}
                  className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50"
                >
                  Elimina scheda
                </button>
              </div>
            ) : null}
          </div>
          <div className="mt-4 space-y-4">
            <label className="space-y-1 block">
              <span className="text-sm font-medium text-zinc-700">Nome scheda</span>
              <input
                value={form.nome}
                onChange={(e) => {
                  setNomeError(null);
                  setForm((prev) => ({ ...prev, nome: e.target.value }));
                }}
                aria-invalid={nomeError ? true : undefined}
                aria-describedby={nomeError ? "scheda-nome-errore" : undefined}
                className={`w-full rounded-xl border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2 ${
                  nomeError
                    ? "border-red-400 bg-red-50/50"
                    : "border-border"
                }`}
              />
              {nomeError ? (
                <p
                  id="scheda-nome-errore"
                  className="text-sm font-medium text-red-600"
                  role="alert"
                >
                  {nomeError}
                </p>
              ) : (
                <p className="text-xs text-zinc-500">
                  Il nome deve essere univoco tra le tue schede.
                </p>
              )}
            </label>

            <div className="overflow-x-auto">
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
                  {form.exercises.map((ex, idx) => (
                    <tr key={ex.rowId} className="border-t border-zinc-100">
                      <td className="px-2 py-2">
                        <ExerciseNameAutocomplete
                          value={ex.nome}
                          onChange={(v) => updateExercise(idx, "nome", v)}
                          suggestions={exerciseSuggestions}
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
              className="rounded-lg border border-border bg-white px-3 py-2 text-sm font-semibold text-zinc-700"
            >
              Aggiungi esercizio
            </button>

            <label className="space-y-1 block">
              <span className="text-sm font-medium text-zinc-700">Note</span>
              <textarea
                value={form.note}
                onChange={(e) => setForm((prev) => ({ ...prev, note: e.target.value }))}
                className="min-h-24 w-full rounded-xl border border-border px-3 py-2 text-sm"
              />
            </label>

            <button
              type="button"
              onClick={saveTemplate}
              className="rounded-xl bg-[#FF5722] px-4 py-2.5 text-sm font-semibold text-white"
            >
              {selectedId ? "Aggiorna template" : "Crea template"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
