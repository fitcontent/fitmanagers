import { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";

export type FitnessGoal =
  | "perdere peso"
  | "mettere muscolo"
  | "allenamento specifico";

export const FITNESS_GOAL_OPTIONS: { value: FitnessGoal; label: string }[] = [
  { value: "perdere peso", label: "Perdere peso" },
  { value: "mettere muscolo", label: "Mettere muscolo" },
  { value: "allenamento specifico", label: "Allenamento specifico" },
];

export function fitnessGoalLabel(goal: FitnessGoal): string {
  return FITNESS_GOAL_OPTIONS.find((o) => o.value === goal)?.label ?? goal;
}

const ALLOWED_GOALS: readonly FitnessGoal[] = [
  "perdere peso",
  "mettere muscolo",
  "allenamento specifico",
];

export function normalizeObiettivi(raw: unknown): FitnessGoal[] {
  if (Array.isArray(raw)) {
    const list = raw.filter(
      (x): x is FitnessGoal =>
        typeof x === "string" && ALLOWED_GOALS.includes(x as FitnessGoal)
    );
    return list.length > 0 ? list : ["perdere peso"];
  }
  if (
    typeof raw === "string" &&
    ALLOWED_GOALS.includes(raw as FitnessGoal)
  ) {
    return [raw as FitnessGoal];
  }
  return ["perdere peso"];
}

export type PaymentType = "una tantum" | "abbonamento";
export type PaymentStatus = "pagato" | "in ritardo" | "da rinnovare";

export type SessionRecord = {
  id: string;
  date: string;
  time?: string;
  note?: string;
  status?: "completed" | "scheduled";
  focus: string;
  notes: string;
};

export type PaymentRecord = {
  id: string;
  date: string;
  amount: number;
  status: PaymentStatus;
  type: PaymentType;
};

export type ClientProgressMeasures = {
  petto?: string;
  vita?: string;
  fianchi?: string;
  braccioDx?: string;
  braccioSx?: string;
  cosciaDx?: string;
  cosciaSx?: string;
};

export type ClientProgressEntry = {
  id: string;
  clientId: string;
  entryDate: string;
  linkedSessionId: string | null;
  weight: string;
  measures: ClientProgressMeasures;
  photoUrl: string;
  note: string;
  createdAt: string;
};

export type Client = {
  id: string;
  nome: string;
  cognome: string;
  foto: string;
  /** Numero per WhatsApp (formato libero; salvato come testo). */
  telefono: string;
  obiettivo: FitnessGoal[];
  paymentStatus: PaymentStatus;
  paymentType: PaymentType;
  weeklyFrequency: number;
  /** Data ultima sessione (YYYY-MM-DD) o stringa vuota se non impostata. */
  lastSessionDate: string;
  sessions: SessionRecord[];
  payments: PaymentRecord[];
};

export type ArchivedSession = {
  id: string;
  clientId: string;
  clientName: string;
  clientPhoto: string;
  date: string;
  time: string;
  note: string;
  reason: string;
  archivedAt: string;
};

export type WorkoutExercise = {
  nome: string;
  serie: string;
  ripetizioni: string;
  carico: string;
};

export type WorkoutCard = {
  id: string;
  clientId: string;
  exercises: WorkoutExercise[];
  ptNotes: string;
  updatedAt: string;
};

export type WorkoutHistoryEntry = {
  id: string;
  cardId: string;
  changedAt: string;
  action: string;
};

export type WorkoutTemplate = {
  id: string;
  nome: string;
  exercises: WorkoutExercise[];
  note: string;
  updatedAt: string;
};

/** Nomi esercizio unici da tutti i template (per suggerimenti in compilazione schede). */
export function uniqueExerciseNamesFromTemplates(
  templates: WorkoutTemplate[]
): string[] {
  const set = new Set<string>();
  for (const t of templates) {
    for (const ex of t.exercises) {
      const n = ex.nome.trim();
      if (n) set.add(n);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "it"));
}

export function newWorkoutTableRowId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `row-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** True se un altro template ha lo stesso nome (stesso testo, senza distinguere maiuscole/minuscole). */
export function isWorkoutTemplateNomeTaken(
  templates: WorkoutTemplate[],
  nome: string,
  excludeTemplateId?: string | null
): boolean {
  const key = nome.trim().toLowerCase();
  if (!key) return false;
  return templates.some(
    (t) =>
      t.id !== excludeTemplateId && t.nome.trim().toLowerCase() === key
  );
}

/**
 * Nome suggerito per una copia: `x` → `x_1`, `x_1` → `x_2`, salta numeri già usati.
 */
export function suggestDuplicateWorkoutTemplateNome(
  templates: WorkoutTemplate[],
  sourceNome: string
): string {
  const trimmed = sourceNome.trim();
  const suffixMatch = trimmed.match(/^(.+)_(\d+)$/);
  const stem = suffixMatch ? suffixMatch[1].trim() : trimmed;
  let n = suffixMatch ? parseInt(suffixMatch[2], 10) + 1 : 1;

  const taken = new Set(templates.map((t) => t.nome.trim().toLowerCase()));
  let candidate = `${stem}_${n}`;
  while (taken.has(candidate.trim().toLowerCase())) {
    n += 1;
    candidate = `${stem}_${n}`;
  }
  return candidate;
}

type ClientRow = {
  id: string;
  user_id: string;
  nome: string;
  cognome: string;
  foto: string | null;
  telefono: string | null;
  obiettivo: FitnessGoal[] | unknown;
  payment_status: PaymentStatus;
  payment_type: PaymentType;
  weekly_frequency: number;
  last_session_date: string | null;
  payments: PaymentRecord[] | null;
};

type ClientProgressRow = {
  id: string;
  user_id: string;
  client_id: string;
  entry_date: string | null;
  linked_session_id: string | null;
  weight: string | null;
  measures: ClientProgressMeasures | null;
  photo_url: string | null;
  note: string | null;
  created_at: string;
};

function mapProgressRow(row: ClientProgressRow): ClientProgressEntry {
  return {
    id: row.id,
    clientId: row.client_id,
    entryDate: row.entry_date ?? "",
    linkedSessionId: row.linked_session_id,
    weight: row.weight ?? "",
    measures: (row.measures as ClientProgressMeasures) ?? {},
    photoUrl: row.photo_url ?? "",
    note: row.note ?? "",
    createdAt: row.created_at,
  };
}

type SessionRow = {
  id: string;
  client_id: string;
  date: string;
  time: string | null;
  note: string | null;
  status: "completed" | "scheduled";
  focus: string | null;
  notes: string | null;
};

function requireUser(user: User | null): asserts user is User {
  if (!user) {
    throw new Error("Utente non autenticato");
  }
}

async function getAuthUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  requireUser(data.user);
  return data.user;
}

function mapClient(row: ClientRow, sessions: SessionRow[]): Client {
  return {
    id: row.id,
    nome: row.nome,
    cognome: row.cognome,
    foto: row.foto ?? "",
    telefono: row.telefono ?? "",
    obiettivo: normalizeObiettivi(row.obiettivo),
    paymentStatus: row.payment_status,
    paymentType: row.payment_type,
    weeklyFrequency: row.weekly_frequency,
    lastSessionDate: row.last_session_date ?? "",
    sessions: sessions.map((s) => ({
      id: s.id,
      date: s.date,
      time: s.time ?? undefined,
      note: s.note ?? undefined,
      status: s.status,
      focus: s.focus ?? "Sessione",
      notes: s.notes ?? "Nessuna nota",
    })),
    payments: row.payments ?? [],
  };
}

export async function fetchClients(): Promise<Client[]> {
  const user = await getAuthUser();
  const { data: clientsRows, error: clientsError } = await supabase
    .from("clients")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (clientsError) throw clientsError;

  const clientIds = (clientsRows ?? []).map((c) => c.id);
  let sessionsRows: SessionRow[] = [];
  if (clientIds.length > 0) {
    const { data, error } = await supabase
      .from("sessions")
      .select("*")
      .in("client_id", clientIds)
      .order("date", { ascending: false })
      .order("time", { ascending: false });
    if (error) throw error;
    sessionsRows = data ?? [];
  }

  return (clientsRows as ClientRow[]).map((row) =>
    mapClient(
      row,
      sessionsRows.filter((s) => s.client_id === row.id)
    )
  );
}

export async function createClient(input: Omit<Client, "id" | "sessions"> & {
  sessions?: SessionRecord[];
}) {
  const user = await getAuthUser();
  const { data, error } = await supabase
    .from("clients")
    .insert({
      user_id: user.id,
      nome: input.nome,
      cognome: input.cognome,
      foto: input.foto || null,
      telefono: input.telefono?.trim() || null,
      obiettivo: input.obiettivo,
      payment_status: input.paymentStatus,
      payment_type: input.paymentType,
      weekly_frequency: input.weeklyFrequency,
      last_session_date:
        input.lastSessionDate?.trim() ? input.lastSessionDate.trim() : null,
      payments: input.payments ?? [],
    })
    .select("*")
    .single();
  if (error) throw error;

  if (input.sessions && input.sessions.length > 0) {
    const { error: sessionsErr } = await supabase.from("sessions").insert(
      input.sessions.map((s) => ({
        user_id: user.id,
        client_id: data.id,
        date: s.date,
        time: s.time ?? null,
        note: s.note ?? null,
        status: s.status ?? "completed",
        focus: s.focus,
        notes: s.notes,
      }))
    );
    if (sessionsErr) throw sessionsErr;
  }
}

export async function updateClient(
  clientId: string,
  patch: Partial<
    Pick<
      Client,
      | "nome"
      | "cognome"
      | "foto"
      | "telefono"
      | "obiettivo"
      | "paymentStatus"
      | "paymentType"
      | "weeklyFrequency"
      | "lastSessionDate"
      | "payments"
    >
  >
) {
  const user = await getAuthUser();
  const payload: Record<string, unknown> = {};
  if (patch.nome !== undefined) payload.nome = patch.nome;
  if (patch.cognome !== undefined) payload.cognome = patch.cognome;
  if (patch.foto !== undefined) payload.foto = patch.foto || null;
  if (patch.telefono !== undefined) payload.telefono = patch.telefono.trim() || null;
  if (patch.obiettivo !== undefined) payload.obiettivo = patch.obiettivo;
  if (patch.paymentStatus !== undefined)
    payload.payment_status = patch.paymentStatus;
  if (patch.paymentType !== undefined) payload.payment_type = patch.paymentType;
  if (patch.weeklyFrequency !== undefined)
    payload.weekly_frequency = patch.weeklyFrequency;
  if (patch.lastSessionDate !== undefined)
    payload.last_session_date = patch.lastSessionDate.trim()
      ? patch.lastSessionDate.trim()
      : null;
  if (patch.payments !== undefined) payload.payments = patch.payments;

  const { error } = await supabase
    .from("clients")
    .update(payload)
    .eq("id", clientId)
    .eq("user_id", user.id);
  if (error) throw error;
}

export async function deleteClient(clientId: string) {
  const user = await getAuthUser();
  const { error } = await supabase
    .from("clients")
    .delete()
    .eq("id", clientId)
    .eq("user_id", user.id);
  if (error) throw error;
}

export async function addSession(clientId: string, session: SessionRecord) {
  const user = await getAuthUser();
  const { error } = await supabase.from("sessions").insert({
    user_id: user.id,
    client_id: clientId,
    date: session.date,
    time: session.time ?? null,
    note: session.note ?? null,
    status: session.status ?? "completed",
    focus: session.focus,
    notes: session.notes,
  });
  if (error) throw error;
}

export async function updateSession(
  sessionId: string,
  patch: Partial<SessionRecord>
) {
  const user = await getAuthUser();
  const payload: Record<string, unknown> = {};
  if (patch.date !== undefined) payload.date = patch.date;
  if (patch.time !== undefined) payload.time = patch.time ?? null;
  if (patch.note !== undefined) payload.note = patch.note ?? null;
  if (patch.status !== undefined) payload.status = patch.status;
  if (patch.focus !== undefined) payload.focus = patch.focus;
  if (patch.notes !== undefined) payload.notes = patch.notes;

  const { error } = await supabase
    .from("sessions")
    .update(payload)
    .eq("id", sessionId)
    .eq("user_id", user.id);
  if (error) throw error;
}

export async function deleteSession(sessionId: string) {
  const user = await getAuthUser();
  const { error } = await supabase
    .from("sessions")
    .delete()
    .eq("id", sessionId)
    .eq("user_id", user.id);
  if (error) throw error;
}

export async function fetchArchivedSessions(): Promise<ArchivedSession[]> {
  const user = await getAuthUser();
  const { data, error } = await supabase
    .from("archived_sessions")
    .select("*")
    .eq("user_id", user.id)
    .order("archived_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    clientId: row.client_id,
    clientName: row.client_name,
    clientPhoto: row.client_photo ?? "",
    date: row.date,
    time: row.time,
    note: row.note ?? "",
    reason: row.reason,
    archivedAt: row.archived_at,
  }));
}

export async function createArchivedSession(session: ArchivedSession) {
  const user = await getAuthUser();
  const { error } = await supabase.from("archived_sessions").insert({
    id: session.id,
    user_id: user.id,
    client_id: session.clientId,
    client_name: session.clientName,
    client_photo: session.clientPhoto || null,
    date: session.date,
    time: session.time,
    note: session.note || null,
    reason: session.reason,
    archived_at: session.archivedAt,
  });
  if (error) throw error;
}

const baseWorkoutTemplates: Array<{
  id: string;
  name: string;
  exercises: WorkoutExercise[];
  note: string;
}> = [
  {
    id: "full-body-base",
    name: "Full Body Base",
    exercises: [
      { nome: "Squat", serie: "4", ripetizioni: "8-10", carico: "RPE 7" },
      { nome: "Panca piana", serie: "4", ripetizioni: "8", carico: "RPE 7" },
      { nome: "Rematore", serie: "3", ripetizioni: "10", carico: "Moderato" },
    ],
    note: "Template base full body su 3 giorni.",
  },
  {
    id: "hypertrophy-upper-lower",
    name: "Upper/Lower Ipertrofia",
    exercises: [
      { nome: "Leg Press", serie: "4", ripetizioni: "10-12", carico: "Progressivo" },
      { nome: "Lat Machine", serie: "4", ripetizioni: "8-12", carico: "Moderato" },
      { nome: "Military Press", serie: "3", ripetizioni: "8-10", carico: "RPE 8" },
    ],
    note: "Template ipertrofia per split upper/lower.",
  },
  {
    id: "weight-loss-circuit",
    name: "Circuito Dimagrimento",
    exercises: [
      { nome: "Affondi camminati", serie: "3", ripetizioni: "12", carico: "Corpo libero" },
      { nome: "Push-up", serie: "3", ripetizioni: "Max", carico: "-" },
      { nome: "Kettlebell Swing", serie: "4", ripetizioni: "20", carico: "Leggero/medio" },
    ],
    note: "Template metabolico per dimagrimento.",
  },
];

type WorkoutTemplateRow = {
  id: string;
  user_id: string;
  nome: string;
  exercises: WorkoutExercise[] | null;
  note: string | null;
  updated_at: string;
};

export async function fetchWorkoutCard(clientId: string): Promise<WorkoutCard | null> {
  const user = await getAuthUser();
  const { data, error } = await supabase
    .from("workout_cards")
    .select("*")
    .eq("client_id", clientId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    id: data.id,
    clientId: data.client_id,
    exercises: (data.exercises ?? []) as WorkoutExercise[],
    ptNotes: data.pt_notes ?? "",
    updatedAt: data.updated_at,
  };
}

export async function saveWorkoutCard(input: {
  clientId: string;
  exercises: WorkoutExercise[];
  ptNotes: string;
}): Promise<WorkoutCard> {
  const user = await getAuthUser();
  const { data, error } = await supabase
    .from("workout_cards")
    .upsert(
      {
        user_id: user.id,
        client_id: input.clientId,
        exercises: input.exercises,
        pt_notes: input.ptNotes,
      },
      { onConflict: "client_id" }
    )
    .select("*")
    .single();
  if (error) throw error;
  return {
    id: data.id,
    clientId: data.client_id,
    exercises: (data.exercises ?? []) as WorkoutExercise[],
    ptNotes: data.pt_notes ?? "",
    updatedAt: data.updated_at,
  };
}

export async function addWorkoutHistory(input: {
  cardId: string;
  action: string;
  snapshot: { exercises: WorkoutExercise[]; ptNotes: string };
}) {
  const user = await getAuthUser();
  const { error } = await supabase.from("workout_card_history").insert({
    user_id: user.id,
    card_id: input.cardId,
    action: input.action,
    snapshot: input.snapshot,
  });
  if (error) throw error;
}

export async function fetchWorkoutHistory(cardId: string): Promise<WorkoutHistoryEntry[]> {
  const user = await getAuthUser();
  const { data, error } = await supabase
    .from("workout_card_history")
    .select("*")
    .eq("card_id", cardId)
    .eq("user_id", user.id)
    .order("changed_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    cardId: row.card_id,
    changedAt: row.changed_at,
    action: row.action,
  }));
}

function defaultTemplateObjects(): WorkoutTemplate[] {
  return baseWorkoutTemplates.map((t) => ({
    id: t.id,
    nome: t.name,
    exercises: t.exercises.map((e) => ({ ...e })),
    note: t.note,
    updatedAt: new Date().toISOString(),
  }));
}

export async function fetchWorkoutTemplates(): Promise<WorkoutTemplate[]> {
  const user = await getAuthUser();
  const { data, error } = await supabase
    .from("workout_templates")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });
  if (error) throw error;

  const fromDb = (data as WorkoutTemplateRow[]).map((row) => ({
    id: row.id,
    nome: row.nome,
    exercises: row.exercises ?? [],
    note: row.note ?? "",
    updatedAt: row.updated_at,
  }));
  if (fromDb.length === 0) {
    return defaultTemplateObjects();
  }
  return fromDb;
}

export async function createWorkoutTemplate(input: {
  nome: string;
  exercises: WorkoutExercise[];
  note: string;
}): Promise<WorkoutTemplate> {
  const user = await getAuthUser();
  const { data, error } = await supabase
    .from("workout_templates")
    .insert({
      user_id: user.id,
      nome: input.nome,
      exercises: input.exercises,
      note: input.note,
    })
    .select("*")
    .single();
  if (error) throw error;
  const row = data as WorkoutTemplateRow;
  return {
    id: row.id,
    nome: row.nome,
    exercises: row.exercises ?? [],
    note: row.note ?? "",
    updatedAt: row.updated_at,
  };
}

export async function updateWorkoutTemplate(
  templateId: string,
  patch: Partial<Pick<WorkoutTemplate, "nome" | "exercises" | "note">>
) {
  const user = await getAuthUser();
  const payload: Record<string, unknown> = {};
  if (patch.nome !== undefined) payload.nome = patch.nome;
  if (patch.exercises !== undefined) payload.exercises = patch.exercises;
  if (patch.note !== undefined) payload.note = patch.note;
  const { error } = await supabase
    .from("workout_templates")
    .update(payload)
    .eq("id", templateId)
    .eq("user_id", user.id);
  if (error) throw error;
}

export async function deleteWorkoutTemplate(templateId: string): Promise<void> {
  const user = await getAuthUser();
  const { error } = await supabase
    .from("workout_templates")
    .delete()
    .eq("id", templateId)
    .eq("user_id", user.id);
  if (error) throw error;
}

export function formatDateDisplay(date: string) {
  if (!date?.trim()) return "—";
  const [year, month, day] = date.split("-");
  if (!year || !month || !day) return date;
  return `${day}/${month}/${year}`;
}

function progressEntryHasAnyData(input: {
  entryDate?: string;
  linkedSessionId?: string | null;
  weight?: string;
  measures?: ClientProgressMeasures;
  photoUrl?: string;
  note?: string;
}): boolean {
  if (input.entryDate?.trim()) return true;
  if (input.linkedSessionId) return true;
  if (input.weight?.trim()) return true;
  if (input.photoUrl?.trim()) return true;
  if (input.note?.trim()) return true;
  const m = input.measures ?? {};
  return Object.values(m).some((v) => String(v ?? "").trim() !== "");
}

export async function fetchClientProgress(
  clientId: string
): Promise<ClientProgressEntry[]> {
  const user = await getAuthUser();
  const { data, error } = await supabase
    .from("client_progress")
    .select("*")
    .eq("client_id", clientId)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return ((data ?? []) as ClientProgressRow[]).map(mapProgressRow);
}

export async function addClientProgressEntry(input: {
  clientId: string;
  entryDate?: string;
  linkedSessionId?: string | null;
  weight?: string;
  measures?: ClientProgressMeasures;
  photoUrl?: string;
  note?: string;
}): Promise<ClientProgressEntry> {
  if (!progressEntryHasAnyData(input)) {
    throw new Error(
      "Inserisci almeno un dato (data, sessione, peso, misure, foto o nota)."
    );
  }
  const measures = { ...(input.measures ?? {}) };
  const user = await getAuthUser();
  const { data, error } = await supabase
    .from("client_progress")
    .insert({
      user_id: user.id,
      client_id: input.clientId,
      entry_date: input.entryDate?.trim() || null,
      linked_session_id: input.linkedSessionId || null,
      weight: input.weight?.trim() || null,
      measures: Object.keys(measures).length ? measures : {},
      photo_url: input.photoUrl?.trim() || null,
      note: input.note?.trim() || null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return mapProgressRow(data as ClientProgressRow);
}

export async function deleteClientProgressEntry(entryId: string): Promise<void> {
  const user = await getAuthUser();
  const { error } = await supabase
    .from("client_progress")
    .delete()
    .eq("id", entryId)
    .eq("user_id", user.id);
  if (error) throw error;
}

