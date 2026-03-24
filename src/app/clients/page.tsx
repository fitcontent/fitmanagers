"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Client,
  FITNESS_GOAL_OPTIONS,
  FitnessGoal,
  PaymentStatus,
  PaymentType,
  createClient,
  deleteClient,
  fetchClients,
  fitnessGoalLabel,
  formatDateDisplay,
  updateClient,
} from "@/lib/clients";
import {
  DEFAULT_PHONE_PREFIX,
  joinTelefono,
  PHONE_PREFIX_CUSTOM,
  PHONE_PREFIX_OPTIONS,
  splitTelefonoStored,
} from "@/lib/phone";

const MAX_PHOTO_BYTES = 2.5 * 1024 * 1024;

type FormValues = {
  nome: string;
  cognome: string;
  foto: string;
  telefonoPrefix: string;
  telefonoPrefixFree: string;
  telefonoNumero: string;
  obiettivo: FitnessGoal[];
  paymentType: PaymentType;
  paymentStatus: PaymentStatus;
  weeklyFrequency: number;
  lastSessionDate?: string;
};

const initialForm = (): FormValues => ({
  nome: "",
  cognome: "",
  foto: "",
  telefonoPrefix: DEFAULT_PHONE_PREFIX,
  telefonoPrefixFree: "",
  telefonoNumero: "",
  obiettivo: ["perdere peso"],
  paymentType: "abbonamento",
  paymentStatus: "da rinnovare",
  weeklyFrequency: 3,
});

function telefonoFromForm(form: FormValues): string {
  return joinTelefono(
    form.telefonoPrefix,
    form.telefonoNumero,
    form.telefonoPrefix === PHONE_PREFIX_CUSTOM
      ? form.telefonoPrefixFree
      : undefined
  );
}

function statusBadgeClass(status: PaymentStatus) {
  if (status === "pagato") {
    return "bg-emerald-100 text-emerald-700";
  }
  if (status === "in ritardo") {
    return "bg-red-100 text-red-700";
  }
  return "bg-amber-100 text-amber-700";
}

function toLabel(status: PaymentStatus) {
  if (status === "pagato") return "Pagato";
  if (status === "in ritardo") return "In ritardo";
  return "Da rinnovare";
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [menuClientId, setMenuClientId] = useState<string | null>(null);
  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const [form, setForm] = useState<FormValues>(() => initialForm());

  useEffect(() => {
    let mounted = true;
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

  const fullNameMap = useMemo(
    () =>
      new Map(
        clients.map((c) => [c.id, `${c.nome.trim()} ${c.cognome.trim()}`.trim()])
      ),
    [clients]
  );

  const openAddModal = () => {
    setEditingClientId(null);
    setForm(initialForm());
    setIsModalOpen(true);
  };

  const openEditModal = (client: Client) => {
    setEditingClientId(client.id);
    const sp = splitTelefonoStored(client.telefono ?? "");
    setForm({
      nome: client.nome,
      cognome: client.cognome,
      foto: client.foto,
      telefonoPrefix: sp.isCustomPrefix ? PHONE_PREFIX_CUSTOM : sp.prefix,
      telefonoPrefixFree: sp.isCustomPrefix ? sp.prefix : "",
      telefonoNumero: sp.number,
      obiettivo: [...client.obiettivo],
      paymentType: client.paymentType,
      paymentStatus: client.paymentStatus,
      weeklyFrequency: client.weeklyFrequency,
      lastSessionDate: client.lastSessionDate || "",
    });
    setIsModalOpen(true);
    setMenuClientId(null);
  };

  const onPhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      window.alert("Seleziona un file immagine (JPG, PNG, WebP…).");
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      window.alert("Immagine troppo grande (massimo 2,5 MB).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        foto: String(reader.result ?? ""),
      }));
    };
    reader.readAsDataURL(file);
  };

  const removeClientById = async (id: string) => {
    const name = fullNameMap.get(id) ?? "questo cliente";
    const confirmed = window.confirm(`Eliminare ${name}?`);
    if (!confirmed) return;
    await deleteClient(id);
    setClients((prev) => prev.filter((c) => c.id !== id));
    setMenuClientId(null);
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!form.nome.trim() || !form.cognome.trim()) {
      return;
    }
    if (form.obiettivo.length === 0) {
      return;
    }

    if (editingClientId) {
      await updateClient(editingClientId, {
        nome: form.nome.trim(),
        cognome: form.cognome.trim(),
        foto: form.foto.trim(),
        telefono: telefonoFromForm(form),
        obiettivo: form.obiettivo,
        paymentType: form.paymentType,
        paymentStatus: form.paymentStatus,
        weeklyFrequency: form.weeklyFrequency,
        lastSessionDate: form.lastSessionDate ?? "",
      });
      setClients((prev) =>
        prev.map((c) =>
          c.id === editingClientId
            ? {
                ...c,
                nome: form.nome.trim(),
                cognome: form.cognome.trim(),
                foto: form.foto.trim(),
                telefono: telefonoFromForm(form),
                obiettivo: form.obiettivo,
                paymentType: form.paymentType,
                paymentStatus: form.paymentStatus,
                weeklyFrequency: form.weeklyFrequency,
                lastSessionDate: form.lastSessionDate ?? "",
              }
            : c
        )
      );
    } else {
      const today = new Date().toISOString().slice(0, 10);
      await createClient({
        nome: form.nome.trim(),
        cognome: form.cognome.trim(),
        foto: form.foto.trim(),
        telefono: telefonoFromForm(form),
        obiettivo: form.obiettivo,
        paymentStatus: form.paymentStatus,
        paymentType: form.paymentType,
        weeklyFrequency: form.weeklyFrequency,
        lastSessionDate: "",
        payments: [
          {
            id: `p-${Date.now()}`,
            date: today,
            amount: form.paymentType === "abbonamento" ? 120 : 60,
            status: form.paymentStatus,
            type: form.paymentType,
          },
        ],
        sessions: [],
      });
      const refreshed = await fetchClients();
      setClients(refreshed);
    }

    setIsModalOpen(false);
    setEditingClientId(null);
    setForm(initialForm());
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500">
            CRM
          </p>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-zinc-900">
            Clienti
          </h1>
          <p className="text-zinc-600">
            Elenco clienti con obiettivi, stato pagamenti e ultime sessioni.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center rounded-xl bg-[#FF5722] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(255,87,34,0.3)] hover:brightness-105"
        >
          Aggiungi cliente
        </button>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-sm text-zinc-500 font-medium">Lista clienti</div>
            <div className="mt-1 text-sm text-zinc-500">
              Clicca sul nome per aprire il dettaglio cliente.
            </div>
          </div>
          <div className="h-11 w-full md:w-72 rounded-xl border border-border bg-[#FCFCFC] px-3 flex items-center text-sm text-zinc-400">
            Ricerca (placeholder)
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          {loading ? (
            <div className="px-2 py-8 text-sm text-zinc-500">Caricamento clienti...</div>
          ) : null}
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-zinc-500 uppercase tracking-wide">
                <th className="font-medium px-2 py-2">Cliente</th>
                <th className="font-medium px-2 py-2">Obiettivo</th>
                <th className="font-medium px-2 py-2">Pagamento</th>
                <th className="font-medium px-2 py-2">Stato</th>
                <th className="font-medium px-2 py-2">Ultima sessione</th>
                <th className="font-medium px-2 py-2">Azioni</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((client) => (
                <tr
                  key={client.id}
                  className="border-t border-zinc-100 hover:bg-zinc-50/80"
                >
                  <td className="px-2 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 overflow-hidden rounded-full bg-zinc-200 flex items-center justify-center text-xs font-semibold text-zinc-700">
                        {client.foto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={client.foto}
                            alt={`${client.nome} ${client.cognome}`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          `${client.nome[0] ?? ""}${client.cognome[0] ?? ""}`
                        )}
                      </div>
                      <div>
                        <Link
                          href={`/clients/${client.id}`}
                          className="font-semibold text-zinc-900 hover:text-[#FF5722]"
                        >
                          {client.nome} {client.cognome}
                        </Link>
                        <div className="text-xs text-zinc-500">ID: {client.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-3 text-zinc-700">
                    {client.obiettivo.map((g) => fitnessGoalLabel(g)).join(", ")}
                  </td>
                  <td className="px-2 py-3">
                    <span className="text-zinc-700">{client.paymentType}</span>
                  </td>
                  <td className="px-2 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadgeClass(client.paymentStatus)}`}
                    >
                      {toLabel(client.paymentStatus)}
                    </span>
                  </td>
                  <td className="px-2 py-3 text-zinc-700">
                    {formatDateDisplay(client.lastSessionDate)}
                  </td>
                  <td className="px-2 py-3">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setMenuClientId((prev) =>
                            prev === client.id ? null : client.id
                          )
                        }
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white text-lg leading-none text-zinc-700 hover:bg-zinc-50"
                        aria-label={`Apri menu ${client.nome} ${client.cognome}`}
                      >
                        ⋮
                      </button>
                      {menuClientId === client.id ? (
                        <div className="absolute right-0 top-10 z-20 w-44 rounded-xl border border-border bg-white p-1.5 shadow-lg">
                          <button
                            type="button"
                            onClick={() => openEditModal(client)}
                            className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                          >
                            Modifica dati
                          </button>
                          <button
                            type="button"
                            onClick={() => removeClientById(client.id)}
                            className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                          >
                            Elimina cliente
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              {clients.length === 0 ? (
                <tr className="border-t border-zinc-100">
                  <td
                    className="px-2 py-8 text-center text-zinc-500"
                    colSpan={6}
                  >
                    Nessun cliente presente. Clicca su Aggiungi cliente per
                    iniziare.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            onClick={() => setIsModalOpen(false)}
            className="absolute inset-0 bg-black/25"
            aria-label="Chiudi form cliente"
          />
          <div className="absolute inset-x-4 top-10 mx-auto w-full max-w-2xl rounded-2xl border border-border bg-white p-5 shadow-2xl">
            <div className="mb-4">
              <h2 className="text-xl font-bold text-zinc-900">
                {editingClientId ? "Modifica cliente" : "Aggiungi cliente"}
              </h2>
              <p className="text-sm text-zinc-500 mt-1">
                Compila i dati principali del cliente.
              </p>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="text-sm font-medium text-zinc-700">Nome</span>
                  <input
                    required
                    value={form.nome}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, nome: e.target.value }))
                    }
                    className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-sm font-medium text-zinc-700">
                    Cognome
                  </span>
                  <input
                    required
                    value={form.cognome}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, cognome: e.target.value }))
                    }
                    className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
                  />
                </label>
              </div>

              <div className="rounded-xl border border-border p-4">
                <div className="text-sm font-medium text-zinc-700">
                  Foto profilo
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-border bg-zinc-100">
                    {form.foto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={form.foto}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-zinc-500">
                        {(form.nome[0] ?? "?") + (form.cognome[0] ?? "")}
                      </div>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <label className="inline-flex w-fit cursor-pointer items-center rounded-lg bg-[#FF5722] px-3 py-2 text-sm font-semibold text-white hover:brightness-105">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="sr-only"
                        onChange={onPhotoFile}
                      />
                      Carica foto
                    </label>
                    {form.foto ? (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, foto: "" }))}
                        className="w-fit text-sm font-medium text-red-600 hover:underline"
                      >
                        Rimuovi foto
                      </button>
                    ) : null}
                    <p className="text-xs text-zinc-500">
                      JPG, PNG, WebP o GIF. Massimo 2,5 MB.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-sm font-medium text-zinc-700">
                  Telefono (WhatsApp)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={
                      form.telefonoPrefix === PHONE_PREFIX_CUSTOM
                        ? PHONE_PREFIX_CUSTOM
                        : PHONE_PREFIX_OPTIONS.some(
                            (o) => o.value === form.telefonoPrefix
                          )
                          ? form.telefonoPrefix
                          : PHONE_PREFIX_CUSTOM
                    }
                    onChange={(e) => {
                      const v = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        telefonoPrefix: v,
                        telefonoPrefixFree:
                          v === PHONE_PREFIX_CUSTOM &&
                          !prev.telefonoPrefixFree.trim()
                            ? "+"
                            : prev.telefonoPrefixFree,
                      }));
                    }}
                    className="min-w-[11rem] cursor-pointer rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-medium text-zinc-900 outline-none ring-[#FF5722] focus:ring-2"
                  >
                    {PHONE_PREFIX_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                    <option value={PHONE_PREFIX_CUSTOM}>Altro…</option>
                  </select>
                  {form.telefonoPrefix === PHONE_PREFIX_CUSTOM ? (
                    <input
                      type="text"
                      inputMode="tel"
                      autoComplete="tel-country-code"
                      value={form.telefonoPrefixFree}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          telefonoPrefixFree: e.target.value,
                        }))
                      }
                      placeholder="+352"
                      className="w-28 rounded-xl border border-border px-3 py-2.5 text-sm font-medium outline-none ring-[#FF5722] focus:ring-2"
                    />
                  ) : null}
                  <input
                    type="tel"
                    value={form.telefonoNumero}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        telefonoNumero: e.target.value,
                      }))
                    }
                    placeholder="333 123 4567"
                    className="min-w-[10rem] flex-1 rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
                    autoComplete="tel-national"
                  />
                </div>
                <p className="text-xs text-zinc-500">
                  Prefisso predefinito Italia (+39). Cambia dal menu se il cliente
                  ha un altro paese.
                </p>
              </div>

              <fieldset className="space-y-2 rounded-xl border border-border p-4">
                <legend className="px-1 text-sm font-medium text-zinc-700">
                  Obiettivi (seleziona uno o più)
                </legend>
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  {FITNESS_GOAL_OPTIONS.map(({ value, label }) => (
                    <label
                      key={value}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-white px-3 py-2 text-sm has-[:checked]:border-[#FF5722] has-[:checked]:bg-[#FFF8F5]"
                    >
                      <input
                        type="checkbox"
                        checked={form.obiettivo.includes(value)}
                        onChange={() =>
                          setForm((prev) => {
                            const has = prev.obiettivo.includes(value);
                            const next = has
                              ? prev.obiettivo.filter((g) => g !== value)
                              : [...prev.obiettivo, value];
                            if (next.length === 0) return prev;
                            return { ...prev, obiettivo: next };
                          })
                        }
                        className="rounded border-zinc-300 text-[#FF5722] focus:ring-[#FF5722]"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="text-sm font-medium text-zinc-700">
                    Tipo pagamento
                  </span>
                  <select
                    value={form.paymentType}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        paymentType: e.target.value as PaymentType,
                      }))
                    }
                    className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
                  >
                    <option value="una tantum">Una tantum</option>
                    <option value="abbonamento">Abbonamento</option>
                  </select>
                </label>
              </div>

              <div
                className={`grid gap-4 ${editingClientId ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
              >
                <label className="space-y-1.5">
                  <span className="text-sm font-medium text-zinc-700">
                    Frequenza settimanale
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={7}
                    value={form.weeklyFrequency}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        weeklyFrequency: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-sm font-medium text-zinc-700">
                    Stato pagamento
                  </span>
                  <select
                    value={form.paymentStatus}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        paymentStatus: e.target.value as PaymentStatus,
                      }))
                    }
                    className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
                  >
                    <option value="pagato">Pagato</option>
                    <option value="in ritardo">In ritardo</option>
                    <option value="da rinnovare">Da rinnovare</option>
                  </select>
                </label>
                {editingClientId ? (
                  <label className="space-y-1.5">
                    <span className="text-sm font-medium text-zinc-700">
                      Ultima sessione
                    </span>
                    <input
                      type="date"
                      value={form.lastSessionDate ?? ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          lastSessionDate: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none ring-[#FF5722] focus:ring-2"
                    />
                  </label>
                ) : null}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#FF5722] px-4 py-2.5 text-sm font-semibold text-white hover:brightness-105"
                >
                  {editingClientId ? "Salva modifiche" : "Crea cliente"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

