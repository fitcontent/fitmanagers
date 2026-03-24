"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Client,
  fetchClients,
  formatDateDisplay,
} from "@/lib/clients";
import { buildClientWhatsappWaMeUrl, getClientRiskInfo } from "@/lib/clientRisk";

export default function ClientiARischioPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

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

  const atRisk = useMemo(() => {
    const list = clients
      .map((c) => ({ client: c, risk: getClientRiskInfo(c) }))
      .filter((x) => x.risk.isAtRisk);

    list.sort((a, b) => {
      const da = a.risk.daysInactive;
      const db = b.risk.daysInactive;
      if (da === null && db === null) return 0;
      if (da === null) return -1;
      if (db === null) return 1;
      return db - da;
    });

    return list;
  }, [clients]);

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500">
          Retention
        </p>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-zinc-900">
          Clienti a rischio
        </h1>
        <p className="max-w-2xl text-zinc-600">
          Un cliente è evidenziato se i giorni senza sessione superano 1,5 volte
          l’intervallo atteso tra gli allenamenti (7 ÷ frequenza settimanale).
          Esempio: 3 volte a settimana → soglia circa{" "}
          <span className="font-semibold text-zinc-800">3,5 giorni</span>; 1 volta
          a settimana → circa <span className="font-semibold text-zinc-800">10,5 giorni</span>.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_8px_30px_rgba(17,24,39,0.04)]">
        {loading ? (
          <p className="text-sm text-zinc-500">Caricamento…</p>
        ) : atRisk.length === 0 ? (
          <p className="text-sm text-zinc-600">
            Nessun cliente a rischio al momento. Ottimo lavoro nel tenere tutti
            allineati alla frequenza concordata.
          </p>
        ) : (
          <ul className="space-y-4">
            {atRisk.map(({ client, risk }) => {
              const wa = buildClientWhatsappWaMeUrl(client.telefono, client.nome);
              return (
                <li
                  key={client.id}
                  className="flex flex-col gap-4 rounded-2xl border border-[#FFD2C4] bg-[#FFFBF9] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 flex-1 gap-4">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-zinc-200">
                      {client.foto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={client.foto}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-sm font-bold text-zinc-600">
                          {client.nome[0]}
                          {client.cognome[0]}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/clients/${client.id}`}
                        className="font-semibold text-zinc-900 hover:text-[#FF5722]"
                      >
                        {client.nome} {client.cognome}
                      </Link>
                      <p className="mt-1 text-sm text-zinc-700">{risk.reasonLine}</p>
                      {risk.lastSessionDateYmd ? (
                        <p className="mt-1 text-xs text-zinc-500">
                          Ultima sessione considerata:{" "}
                          {formatDateDisplay(risk.lastSessionDateYmd)}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
                    {wa ? (
                      <a
                        href={wa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-105"
                      >
                        Contatta
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled
                        title="Aggiungi il numero di telefono nella scheda cliente"
                        className="inline-flex cursor-not-allowed items-center justify-center rounded-xl border border-zinc-200 bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-400"
                      >
                        Contatta
                      </button>
                    )}
                    <span className="text-center text-[10px] text-zinc-400 sm:text-right">
                      {wa
                        ? "WhatsApp con messaggio precompilato"
                        : "Serve un telefono in scheda cliente"}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
