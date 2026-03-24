import type { Client } from "./clients";

const WEEKLY_GOAL_KEY = "fitmanagers.dashboard.weeklySessionGoal";

export function toLocalYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Lunedì della settimana locale che contiene `d`. */
export function getMonday(d: Date): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = copy.getDay();
  const offset = dow === 0 ? -6 : 1 - dow;
  copy.setDate(copy.getDate() + offset);
  return copy;
}

const DAY_LABELS = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

export type WeekDayCount = {
  label: string;
  ymd: string;
  count: number;
};

/** Sessioni (tabella `sessions`, non archiviate) per giorno nella settimana corrente. */
export function getCurrentWeekSessionsByDay(clients: Client[]): {
  days: WeekDayCount[];
  weekTotal: number;
  weekRangeLabel: string;
} {
  const today = new Date();
  const monday = getMonday(today);
  const days: WeekDayCount[] = [];
  let weekTotal = 0;

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const ymd = toLocalYmd(d);
    let count = 0;
    for (const c of clients) {
      for (const s of c.sessions) {
        if (s.date === ymd) count += 1;
      }
    }
    weekTotal += count;
    days.push({ label: DAY_LABELS[i], ymd, count });
  }

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const weekRangeLabel = `${formatShortIt(monday)} – ${formatShortIt(sunday)}`;

  return { days, weekTotal, weekRangeLabel };
}

function formatShortIt(d: Date): string {
  return d.toLocaleDateString("it-IT", {
    day: "numeric",
    month: "short",
  });
}

export function getWeeklySessionGoal(): number {
  if (typeof window === "undefined") return 10;
  try {
    const raw = window.localStorage.getItem(WEEKLY_GOAL_KEY);
    const n = raw ? parseInt(raw, 10) : 10;
    return Number.isFinite(n) && n >= 1 ? n : 10;
  } catch {
    return 10;
  }
}

export function setWeeklySessionGoal(n: number): void {
  if (typeof window === "undefined") return;
  const v = Math.max(1, Math.min(200, Math.round(n)));
  window.localStorage.setItem(WEEKLY_GOAL_KEY, String(v));
}
