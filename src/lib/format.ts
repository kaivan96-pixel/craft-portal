const TZ = "Asia/Kolkata";

export function inr(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  return "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** "6 Jan 2027" from a date (YYYY-MM-DD) or timestamp. */
export function day(d: string | null | undefined, withYear = true) {
  if (!d) return "";
  const date = d.length === 10 ? new Date(d + "T00:00:00+05:30") : new Date(d);
  return date.toLocaleDateString("en-IN", {
    day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}), timeZone: TZ,
  });
}

/** "15 Dec 2026, 3:42 pm" in India time. */
export function dayTime(ts: string | null | undefined) {
  if (!ts) return "";
  return new Date(ts).toLocaleString("en-IN", {
    day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
    hour12: true, timeZone: TZ,
  });
}

export function todayIST() {
  return new Date().toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD
}

export function qty(n: number | string) {
  return Number(n).toLocaleString("en-IN", { maximumFractionDigits: 3 });
}
