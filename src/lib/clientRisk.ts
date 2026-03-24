import type { Client } from "./clients";
import { normalizePhoneDigitsForWaMe } from "./phone";

function timestampToYmd(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Giorni attesi tra una sessione e l'altra (7 / frequenza settimanale). */
export function expectedDaysBetweenSessions(weeklyFrequency: number): number {
  const f = Math.max(1, weeklyFrequency || 1);
  return 7 / f;
}

/** Soglia oltre la quale il cliente è considerato a rischio (×1.5). */
export function riskThresholdDays(weeklyFrequency: number): number {
  return expectedDaysBetweenSessions(weeklyFrequency) * 1.5;
}

/** Timestamp UTC dell'ultima sessione completata (passata o oggi), o null. */
export function getLastTrainingTimestampMs(client: Client): number | null {
  const now = Date.now();
  let maxMs: number | null = null;

  for (const s of client.sessions) {
    const status = s.status ?? "completed";
    if (status === "scheduled") continue;
    const t = new Date(`${s.date}T${s.time ?? "23:59:59"}`).getTime();
    if (!Number.isFinite(t) || t > now) continue;
    if (maxMs === null || t > maxMs) maxMs = t;
  }

  if (client.lastSessionDate?.trim()) {
    const t = new Date(`${client.lastSessionDate.trim()}T12:00:00`).getTime();
    if (Number.isFinite(t) && t <= now && (maxMs === null || t > maxMs)) {
      maxMs = t;
    }
  }

  return maxMs;
}

export type ClientRiskInfo = {
  isAtRisk: boolean;
  /** Giorni interi dall'ultima sessione; null se mai registrata una sessione completata. */
  daysInactive: number | null;
  thresholdDays: number;
  expectedDaysBetween: number;
  /** Data ultima sessione stimata (YYYY-MM-DD) o null. */
  lastSessionDateYmd: string | null;
  /** Testo breve per l'UI. */
  reasonLine: string;
};

export function getClientRiskInfo(client: Client): ClientRiskInfo {
  const freq = Math.max(1, client.weeklyFrequency || 1);
  const expectedDaysBetween = expectedDaysBetweenSessions(freq);
  const thresholdDays = riskThresholdDays(freq);

  const lastMs = getLastTrainingTimestampMs(client);
  if (lastMs === null) {
    return {
      isAtRisk: true,
      daysInactive: null,
      thresholdDays,
      expectedDaysBetween,
      lastSessionDateYmd: null,
      reasonLine:
        "Nessuna sessione completata registrata: non è possibile verificare l’ultimo allenamento.",
    };
  }

  const daysInactive = Math.floor((Date.now() - lastMs) / 86_400_000);
  const isAtRisk = daysInactive > thresholdDays;
  const lastSessionDateYmd = timestampToYmd(lastMs);

  const thresholdRounded =
    thresholdDays % 1 === 0
      ? String(thresholdDays)
      : thresholdDays.toFixed(1).replace(/\.0$/, "");

  return {
    isAtRisk,
    daysInactive,
    thresholdDays,
    expectedDaysBetween,
    lastSessionDateYmd,
    reasonLine: isAtRisk
      ? `Inattività: ${daysInactive} giorni senza sessione (soglia ${thresholdRounded} giorni per ${freq}x/settimana).`
      : "",
  };
}

/**
 * https://wa.me/[numero]?text=... come da specifica FitManagers.
 * Ritorna null se non c’è un numero valido.
 */
export function buildClientWhatsappWaMeUrl(
  telefono: string,
  nomeCliente: string
): string | null {
  const n = normalizePhoneDigitsForWaMe(telefono);
  if (!n) return null;
  const first = nomeCliente.trim() || "ciao";
  const text = `Ehi ${first}, tutto bene? Non ti vedo da un po' 💪`;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
