/** Prefisso predefinito per nuovi clienti. */
export const DEFAULT_PHONE_PREFIX = "+39";

export const PHONE_PREFIX_OPTIONS: { value: string; label: string }[] = [
  { value: "+39", label: "Italia (+39)" },
  { value: "+41", label: "Svizzera (+41)" },
  { value: "+43", label: "Austria (+43)" },
  { value: "+33", label: "Francia (+33)" },
  { value: "+49", label: "Germania (+49)" },
  { value: "+34", label: "Spagna (+34)" },
  { value: "+44", label: "Regno Unito (+44)" },
  { value: "+1", label: "USA / Canada (+1)" },
  { value: "+351", label: "Portogallo (+351)" },
];

/** Valore option "Altro" nel select prefisso. */
export const PHONE_PREFIX_CUSTOM = "__custom__";

/** Legge il numero salvato (es. +393331234567) in prefisso + resto cifre. */
export function splitTelefonoStored(stored: string): {
  prefix: string;
  number: string;
  isCustomPrefix: boolean;
} {
  const s = stored.trim();
  if (!s) {
    return {
      prefix: DEFAULT_PHONE_PREFIX,
      number: "",
      isCustomPrefix: false,
    };
  }

  const sorted = [...PHONE_PREFIX_OPTIONS]
    .map((o) => o.value)
    .sort((a, b) => b.length - a.length);

  let normalized = s;
  if (!normalized.startsWith("+")) {
    normalized = `+${normalized.replace(/\D/g, "")}`;
  }

  for (const pref of sorted) {
    if (normalized.startsWith(pref)) {
      const num = normalized.slice(pref.length).replace(/\D/g, "");
      return { prefix: pref, number: num, isCustomPrefix: false };
    }
  }

  const m = normalized.match(/^\+(\d{1,4})(\d+)$/);
  if (m) {
    const pref = `+${m[1]}`;
    const num = m[2];
    const known = PHONE_PREFIX_OPTIONS.some((o) => o.value === pref);
    return {
      prefix: pref,
      number: num,
      isCustomPrefix: !known,
    };
  }

  const d = s.replace(/\D/g, "");
  if (d.startsWith("39") && d.length > 10) {
    return {
      prefix: DEFAULT_PHONE_PREFIX,
      number: d.slice(2),
      isCustomPrefix: false,
    };
  }
  if (d.length === 10 && d.startsWith("3")) {
    return {
      prefix: DEFAULT_PHONE_PREFIX,
      number: d,
      isCustomPrefix: false,
    };
  }
  if (d.length > 0) {
    return {
      prefix: DEFAULT_PHONE_PREFIX,
      number: d,
      isCustomPrefix: false,
    };
  }

  return {
    prefix: DEFAULT_PHONE_PREFIX,
    number: "",
    isCustomPrefix: false,
  };
}

/** Salva come stringa unica per DB / WhatsApp. */
export function joinTelefono(
  prefixSelect: string,
  numberDigits: string,
  customPrefix?: string
): string {
  let raw: string;
  if (prefixSelect === PHONE_PREFIX_CUSTOM) {
    raw = customPrefix?.trim() || DEFAULT_PHONE_PREFIX;
  } else {
    raw = prefixSelect.trim() || DEFAULT_PHONE_PREFIX;
  }
  const prefDigits = raw.startsWith("+")
    ? raw.slice(1).replace(/\D/g, "")
    : raw.replace(/\D/g, "");
  if (!prefDigits) return "";
  const n = numberDigits.replace(/\D/g, "");
  if (!n) return "";
  return `+${prefDigits}${n}`;
}

/** Solo cifre, prefisso internazionale senza + (es. 393331234567) per wa.me. */
export function normalizePhoneDigitsForWaMe(raw: string): string | null {
  const d = raw.replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("39") && d.length >= 11) return d;
  if (d.startsWith("0")) return `39${d.slice(1)}`;
  if (d.length === 10 && d.startsWith("3")) return `39${d}`;
  return d;
}

export function formatTelefonoDisplay(stored: string): string {
  const { prefix, number } = splitTelefonoStored(stored);
  if (!number) return "";
  const spaced = number.replace(/(\d{3})(?=\d)/g, "$1 ").trim();
  return `${prefix} ${spaced}`;
}

export function getTelHref(stored: string): string {
  const joined = stored.trim().replace(/\s/g, "");
  if (!joined) return "";
  return `tel:${joined}`;
}
