"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  addSession,
  ArchivedSession,
  Client,
  SessionRecord,
  createArchivedSession,
  deleteSession,
  fetchArchivedSessions,
  fetchClients,
  formatDateDisplay,
  updateClient,
  updateSession,
} from "@/lib/clients";

type AgendaSessionItem = {
  id: string;
  clientId: string;
  clientName: string;
  clientPhoto: string;
  date: string;
  time: string;
  note: string;
  status: "completed" | "scheduled";
};

type EditDraft = {
  sessionId: string;
  clientId: string;
  date: string;
  time: string;
  note: string;
};

type DeleteDraft = {
  sessionId: string;
  clientId: string;
  clientName: string;
  date: string;
  time: string;
  note: string;
};

function toDateKey(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fromDateKey(dateKey: string) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function parseTimeValue(time: string) {
  const [h, m] = time.split(":").map((v) => Number(v || 0));
  return h * 60 + m;
}

function sessionStatus(session: SessionRecord): "completed" | "scheduled" {
  return session.status ?? "completed";
}

type AddDraft = {
  clientId: string;
  search: string;
  date: string;
  time: string;
  note: string;
};

export default function AgendaPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [archivedSessions, setArchivedSessions] = useState<ArchivedSession[]>([]);
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [menuSessionId, setMenuSessionId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [showAddSession, setShowAddSession] = useState(false);
  const [addDraft, setAddDraft] = useState<AddDraft>({
    clientId: "",
    search: "",
    date: toDateKey(new Date()),
    time: "18:00",
    note: "",
  });
  const datePickerRef = useRef<HTMLInputElement>(null);

  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);
  const [deleteDraft, setDeleteDraft] = useState<DeleteDraft | null>(null);
  const [deleteReason, setDeleteReason] = useState("");

  useEffect(() => {
    let mounted = true;
    Promise.all([fetchClients(), fetchArchivedSessions()]).then(
      ([clientsData, archivedData]) => {
        if (!mounted) return;
        setClients(clientsData);
        setArchivedSessions(archivedData);
      }
    );
    return () => {
      mounted = false;
    };
  }, []);

  const sessionsForDay = useMemo(() => {
    const list: AgendaSessionItem[] = [];
    clients.forEach((client) => {
      client.sessions.forEach((session) => {
        if (session.date !== selectedDate) return;
        list.push({
          id: session.id,
          clientId: client.id,
          clientName: `${client.nome} ${client.cognome}`,
          clientPhoto: client.foto,
          date: session.date,
          time: session.time ?? "00:00",
          note: session.note || session.notes || "Nessuna nota",
          status: sessionStatus(session),
        });
      });
    });

    return list.sort((a, b) => parseTimeValue(a.time) - parseTimeValue(b.time));
  }, [clients, selectedDate]);

  const archivedOrdered = useMemo(
    () =>
      [...archivedSessions].sort((a, b) => {
        const aMs = new Date(`${a.date}T${a.time}`).getTime();
        const bMs = new Date(`${b.date}T${b.time}`).getTime();
        return bMs - aMs;
      }),
    [archivedSessions]
  );

  const shiftDay = (offset: number) => {
    const current = fromDateKey(selectedDate);
    current.setDate(current.getDate() + offset);
    setSelectedDate(toDateKey(current));
  };

  const filteredClients = useMemo(() => {
    const q = addDraft.search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) =>
      `${c.nome} ${c.cognome}`.toLowerCase().includes(q)
    );
  }, [clients, addDraft.search]);

  const openAddSessionModal = () => {
    setAddDraft({
      clientId: clients[0]?.id ?? "",
      search: "",
      date: selectedDate,
      time: "18:00",
      note: "",
    });
    setShowAddSession(true);
  };

  const saveAddedSession = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!addDraft.clientId) return;

    const isFuture =
      new Date(`${addDraft.date}T${addDraft.time}`).getTime() > Date.now();

    const targetClient = clients.find((c) => c.id === addDraft.clientId);
    if (!targetClient) return;
    const newSession: SessionRecord = {
      id: `s-${targetClient.id}-${Date.now()}`,
      date: addDraft.date,
      time: addDraft.time,
      note: addDraft.note.trim(),
      notes: addDraft.note.trim() || "Nessuna nota",
      focus: isFuture ? "Appuntamento programmato" : "Sessione completata",
      status: isFuture ? "scheduled" : "completed",
    };
    await addSession(targetClient.id, newSession);
    if (
      !isFuture &&
      (!targetClient.lastSessionDate ||
        addDraft.date > targetClient.lastSessionDate)
    ) {
      await updateClient(targetClient.id, { lastSessionDate: addDraft.date });
    }
    setClients(await fetchClients());
    setShowAddSession(false);
  };

  const openEdit = (session: AgendaSessionItem) => {
    setEditDraft({
      sessionId: session.id,
      clientId: session.clientId,
      date: session.date,
      time: session.time,
      note: session.note === "Nessuna nota" ? "" : session.note,
    });
    setMenuSessionId(null);
  };

  const saveEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editDraft) return;
    await updateSession(editDraft.sessionId, {
      date: editDraft.date,
      time: editDraft.time,
      note: editDraft.note.trim(),
      notes: editDraft.note.trim() || "Nessuna nota.",
      status:
        new Date(`${editDraft.date}T${editDraft.time}`).getTime() > Date.now()
          ? "scheduled"
          : "completed",
    });
    setClients(await fetchClients());
    setEditDraft(null);
  };

  const openDelete = (session: AgendaSessionItem) => {
    setDeleteDraft({
      sessionId: session.id,
      clientId: session.clientId,
      clientName: session.clientName,
      date: session.date,
      time: session.time,
      note: session.note,
    });
    setDeleteReason("");
    setMenuSessionId(null);
  };

  const confirmDelete = async () => {
    if (!deleteDraft) return;
    const reason = deleteReason.trim();
    if (!reason) return;

    const archiveEntry: ArchivedSession = {
      id: `arch-${Date.now()}`,
      clientId: deleteDraft.clientId,
      clientName: deleteDraft.clientName,
      clientPhoto:
        clients.find((c) => c.id === deleteDraft.clientId)?.foto ?? "",
      date: deleteDraft.date,
      time: deleteDraft.time,
      note: deleteDraft.note,
      reason,
      archivedAt: new Date().toISOString(),
    };
    await createArchivedSession(archiveEntry);
    await deleteSession(deleteDraft.sessionId);
    setClients(await fetchClients());
    setArchivedSessions(await fetchArchivedSessions());
    setDeleteDraft(null);
    setDeleteReason("");
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500">
            Agenda
          </p>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-zinc-900">
            Agenda
          </h1>
          <p className="text-zinc-600">
            Sessioni del giorno selezionato, ordinate per orario.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openAddSessionModal}
            className="inline-flex items-center justify-center rounded-xl bg-[#FF5722] px-4 py-2.5 text-sm font-semibold text-white hover:brightness-105"
          >
            Aggiungi sessione
          </button>
          <button
            type="button"
            onClick={() => setShowArchived(true)}
            className="inline-flex items-center justify-center rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            Archiviate
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => shiftDay(-1)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-white text-lg font-semibold text-zinc-700 hover:bg-zinc-50"
            aria-label="Giorno precedente"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => shiftDay(1)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-white text-lg font-semibold text-zinc-700 hover:bg-zinc-50"
            aria-label="Giorno successivo"
          >
            →
          </button>
          <label className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-3 py-2 text-sm font-semibold text-zinc-800">
            <button
              type="button"
              onClick={() => {
                if (datePickerRef.current?.showPicker) {
                  datePickerRef.current.showPicker();
                } else {
                  datePickerRef.current?.click();
                }
              }}
              className="hover:text-[#FF5722]"
            >
              {formatDateDisplay(selectedDate)}
            </button>
            <input
              ref={datePickerRef}
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="absolute h-0 w-0 opacity-0 pointer-events-none"
            />
          </label>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
        {sessionsForDay.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-white px-4 py-8 text-center text-zinc-500">
            Nessuna sessione programmata per oggi.
          </div>
        ) : (
          <div className="space-y-3">
            {sessionsForDay.map((session) => (
              <div
                key={session.id}
                className="flex flex-col gap-3 rounded-xl border border-border bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 overflow-hidden rounded-full bg-zinc-200 flex items-center justify-center text-xs font-semibold text-zinc-700">
                    {session.clientPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={session.clientPhoto}
                        alt={session.clientName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      session.clientName
                        .split(" ")
                        .map((p) => p[0] ?? "")
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()
                    )}
                  </div>
                  <div>
                    <Link
                      href={`/clients/${session.clientId}`}
                      className="text-sm font-semibold text-zinc-900 hover:text-[#FF5722]"
                    >
                      {session.clientName}
                    </Link>
                    <div className="text-xs text-zinc-500">
                      {formatDateDisplay(session.date)} - {session.note}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-[#FFF3EF] px-2.5 py-1 text-xs font-semibold text-[#FF5722]">
                    {session.time}
                  </span>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setMenuSessionId((prev) =>
                          prev === session.id ? null : session.id
                        )
                      }
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-white text-lg leading-none text-zinc-700 hover:bg-zinc-50"
                      aria-label="Menu sessione"
                    >
                      ⋮
                    </button>
                    {menuSessionId === session.id ? (
                      <div className="absolute right-0 top-9 z-20 w-36 rounded-xl border border-border bg-white p-1.5 shadow-lg">
                        <button
                          type="button"
                          onClick={() => openEdit(session)}
                          className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                        >
                          Modifica
                        </button>
                        <button
                          type="button"
                          onClick={() => openDelete(session)}
                          className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                        >
                          Elimina
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editDraft ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            onClick={() => setEditDraft(null)}
            className="absolute inset-0 bg-black/25"
            aria-label="Chiudi modifica sessione"
          />
          <div className="absolute inset-x-4 top-10 mx-auto w-full max-w-lg rounded-2xl border border-border bg-white p-5 shadow-2xl">
            <h2 className="text-xl font-bold text-zinc-900">Modifica sessione</h2>
            <form onSubmit={saveEdit} className="mt-4 space-y-3">
              <label className="space-y-1 block">
                <span className="text-sm font-medium text-zinc-700">Data</span>
                <input
                  type="date"
                  value={editDraft.date}
                  onChange={(e) =>
                    setEditDraft((prev) =>
                      prev ? { ...prev, date: e.target.value } : prev
                    )
                  }
                  className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-sm font-medium text-zinc-700">Orario</span>
                <input
                  type="time"
                  value={editDraft.time}
                  onChange={(e) =>
                    setEditDraft((prev) =>
                      prev ? { ...prev, time: e.target.value } : prev
                    )
                  }
                  className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-sm font-medium text-zinc-700">Nota</span>
                <input
                  value={editDraft.note}
                  onChange={(e) =>
                    setEditDraft((prev) =>
                      prev ? { ...prev, note: e.target.value } : prev
                    )
                  }
                  className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
                />
              </label>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditDraft(null)}
                  className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#FF5722] px-4 py-2.5 text-sm font-semibold text-white hover:brightness-105"
                >
                  Salva
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {deleteDraft ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            onClick={() => {
              setDeleteDraft(null);
              setDeleteReason("");
            }}
            className="absolute inset-0 bg-black/25"
            aria-label="Chiudi eliminazione sessione"
          />
          <div className="absolute inset-x-4 top-10 mx-auto w-full max-w-lg rounded-2xl border border-border bg-white p-5 shadow-2xl">
            <h2 className="text-xl font-bold text-zinc-900">Elimina sessione</h2>
            <p className="mt-1 text-sm text-zinc-600">
              Per eliminare la sessione devi inserire un motivo.
            </p>
            <label className="mt-4 block space-y-1">
              <span className="text-sm font-medium text-zinc-700">
                Motivo (obbligatorio)
              </span>
              <textarea
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                className="min-h-24 w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
                placeholder="Scrivi il motivo dell'eliminazione..."
              />
            </label>
            <div className="pt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteDraft(null);
                  setDeleteReason("");
                }}
                className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={!deleteReason.trim()}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Conferma eliminazione
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showArchived ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            onClick={() => setShowArchived(false)}
            className="absolute inset-0 bg-black/25"
            aria-label="Chiudi archivio sessioni"
          />
          <div className="absolute inset-x-4 top-8 mx-auto w-full max-w-3xl rounded-2xl border border-border bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-zinc-900">Sessioni archiviate</h2>
              <button
                type="button"
                onClick={() => setShowArchived(false)}
                className="rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                Chiudi
              </button>
            </div>

            <div className="mt-4 max-h-[65vh] overflow-auto space-y-2 pr-1">
              {archivedOrdered.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-zinc-500">
                  Nessuna sessione archiviata.
                </div>
              ) : (
                archivedOrdered.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border px-3 py-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-semibold text-zinc-900">
                        {item.clientName}
                      </div>
                      <div className="text-xs text-zinc-500">
                        {formatDateDisplay(item.date)} {item.time}
                      </div>
                    </div>
                    <div className="mt-1 text-sm text-zinc-600">
                      Nota: {item.note || "Nessuna nota"}
                    </div>
                    <div className="mt-1 text-sm text-red-700">
                      Motivo: {item.reason}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}

      {showAddSession ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            onClick={() => setShowAddSession(false)}
            className="absolute inset-0 bg-black/25"
            aria-label="Chiudi aggiunta sessione"
          />
          <div className="absolute inset-x-4 top-8 mx-auto w-full max-w-2xl rounded-2xl border border-border bg-white p-5 shadow-2xl">
            <h2 className="text-xl font-bold text-zinc-900">Aggiungi sessione</h2>
            <form onSubmit={saveAddedSession} className="mt-4 space-y-4">
              <label className="space-y-1 block">
                <span className="text-sm font-medium text-zinc-700">
                  Cerca cliente
                </span>
                <input
                  value={addDraft.search}
                  onChange={(e) =>
                    setAddDraft((prev) => ({ ...prev, search: e.target.value }))
                  }
                  placeholder="Nome o cognome"
                  className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
                />
              </label>

              <div className="max-h-44 overflow-auto rounded-xl border border-border">
                {filteredClients.length === 0 ? (
                  <div className="px-3 py-3 text-sm text-zinc-500">
                    Nessun cliente trovato.
                  </div>
                ) : (
                  filteredClients.map((client) => (
                    <label
                      key={client.id}
                      className="flex cursor-pointer items-center gap-3 border-b border-zinc-100 px-3 py-2.5 last:border-b-0 hover:bg-zinc-50"
                    >
                      <input
                        type="radio"
                        name="agenda-client"
                        checked={addDraft.clientId === client.id}
                        onChange={() =>
                          setAddDraft((prev) => ({ ...prev, clientId: client.id }))
                        }
                      />
                      <span className="text-sm font-medium text-zinc-800">
                        {client.nome} {client.cognome}
                      </span>
                    </label>
                  ))
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1 block">
                  <span className="text-sm font-medium text-zinc-700">Data</span>
                  <input
                    type="date"
                    value={addDraft.date}
                    onChange={(e) =>
                      setAddDraft((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-sm font-medium text-zinc-700">Orario</span>
                  <input
                    type="time"
                    value={addDraft.time}
                    onChange={(e) =>
                      setAddDraft((prev) => ({ ...prev, time: e.target.value }))
                    }
                    className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-sm font-medium text-zinc-700">
                    Nota (opzionale)
                  </span>
                  <input
                    value={addDraft.note}
                    onChange={(e) =>
                      setAddDraft((prev) => ({ ...prev, note: e.target.value }))
                    }
                    className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
                  />
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSession(false)}
                  className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  disabled={!addDraft.clientId}
                  className="rounded-xl bg-[#FF5722] px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Salva sessione
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

