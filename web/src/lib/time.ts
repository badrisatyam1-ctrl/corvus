// Relative times and day counts for the console. Takes the locale and the current time as arguments.
// No imports, so the Node tests in web/tests can load this file directly.
export function relTime(iso: string | undefined, locale: string, now: number): string {
  if (!iso) return "–";
  const diff = (now - Date.parse(iso)) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const abs = Math.abs(diff);
  const sign = diff > 0 ? -1 : 1;
  if (abs < 45) return rtf.format(0, "second");
  if (abs < 3600) return rtf.format(sign * Math.round(abs / 60), "minute");
  if (abs < 86400) return rtf.format(sign * Math.round(abs / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(sign * Math.round(abs / 86400), "day");
  return new Date(iso).toLocaleDateString(locale);
}

export function daysUntil(iso: string | undefined, now = Date.now()): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : Math.floor((t - now) / 86400000);
}

export function fmtDateTime(iso: string | number | undefined, locale: string): string {
  if (iso == null || iso === "") return "–";
  const d = typeof iso === "number" ? new Date(iso) : new Date(iso);
  if (Number.isNaN(d.getTime())) return "–";
  return d.toLocaleString(locale, { dateStyle: "medium", timeStyle: "medium" });
}

export function fmtClock(ms: number, seconds = true): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}${seconds ? ":" + p(d.getSeconds()) : ""}`;
}
