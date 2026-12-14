// The backend uses "YYYY-MM-DD HH:mm:ss"; <input type="datetime-local">
// uses "YYYY-MM-DDTHH:mm". These helpers convert between them.

export function parseMatchDate(value: string): Date | null {
  if (!value) return null;
  const normalized = value.replace(" ", "T");
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Zero-pad to two digits ("7" -> "07"). */
export function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** (year, 0-indexed month, day) -> "YYYY-MM-DD". Single source of the
 *  day-key shape shared by the API helpers below and the calendar widgets. */
export function ymd(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

/** Date -> "YYYY-MM-DD HH:mm:ss" for the API (seconds zeroed). */
export function toApiDate(d: Date): string {
  return `${dayKey(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
}

/** Like toApiDate but keeps real seconds. Used as the upcoming/past boundary:
 *  match dates are stored with :00 seconds, so a seconds-precise "now" can't
 *  equal any match date and land it in both lists. */
export function toApiDateSeconds(d: Date): string {
  return `${dayKey(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** Date -> "YYYY-MM-DDTHH:mm" for datetime-local inputs. */
function dateToInputValue(d: Date): string {
  return `${dayKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "YYYY-MM-DD HH:mm:ss" -> "YYYY-MM-DDTHH:mm" for datetime-local inputs. */
export function toInputValue(apiDate: string): string {
  const d = parseMatchDate(apiDate);
  return d ? dateToInputValue(d) : "";
}

/** Current local date/time, rounded to the nearest 10 minutes, as
 *  "YYYY-MM-DDTHH:mm" — aligns with the match form's 10-minute step. */
export function nowInputValue(): string {
  const d = new Date();
  d.setMinutes(Math.round(d.getMinutes() / 10) * 10, 0, 0);
  return dateToInputValue(d);
}

/** "YYYY-MM-DDTHH:mm" (input) -> "YYYY-MM-DD HH:mm:ss" (API). */
export function fromInputValue(input: string): string {
  const d = new Date(input);
  return Number.isNaN(d.getTime()) ? "" : toApiDate(d);
}

const FMT = new Intl.DateTimeFormat("ko-KR", {
  month: "long",
  day: "numeric",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatMatchDate(apiDate: string): string {
  const d = parseMatchDate(apiDate);
  return d ? FMT.format(d) : apiDate;
}

const TIME_FMT = new Intl.DateTimeFormat("ko-KR", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** "YYYY-MM-DD HH:mm:ss" -> local 24h time only, e.g. "19:00". */
export function formatMatchTime(apiDate: string): string {
  const d = parseMatchDate(apiDate);
  return d ? TIME_FMT.format(d) : apiDate;
}

export function isUpcoming(apiDate: string, now: Date): boolean {
  const d = parseMatchDate(apiDate);
  return d ? d.getTime() >= now.getTime() : false;
}

/** Leading calendar day of an API date/datetime string
 *  ("YYYY-MM-DD" or "YYYY-MM-DD HH:mm:ss" -> "YYYY-MM-DD"). The format is
 *  fixed-width so the 10-char prefix is the day; empty for nullish input.
 *  Note: this is a string slice (no timezone conversion) — use toDayKey when
 *  you need the *local* calendar day of a datetime. */
export function dayOf(date: string | null | undefined): string {
  return (date ?? "").slice(0, 10);
}

/** "YYYY-MM-DD HH:mm:ss" -> local "YYYY-MM-DD" (calendar day key). */
export function toDayKey(apiDate: string): string {
  const d = parseMatchDate(apiDate);
  return d ? dayKey(d) : "";
}

/** Date -> local "YYYY-MM-DD". */
export function dayKey(d: Date): string {
  return ymd(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Today as local "YYYY-MM-DD". toISOString() 기반은 UTC라 KST 오전 9시 전에 어제가 된다. */
export function today(): string {
  return dayKey(new Date());
}

/** First day of `d`'s year as "YYYY-01-01" — 선수 상세의 기본 집계 시작일(올해). */
export function yearStartKey(d: Date): string {
  return `${d.getFullYear()}-01-01`;
}

/** "YYYY-MM-DD…" -> "MM.DD" (부상 기간·경기 목록 같은 좁은 칸의 짧은 날짜). */
export function shortDay(date?: string | null): string {
  const d = dayOf(date);
  return d.length === 10 ? `${d.slice(5, 7)}.${d.slice(8, 10)}` : d;
}

/** First day of `d`'s month as "YYYY-MM-01". */
export function monthStartKey(d: Date): string {
  return ymd(d.getFullYear(), d.getMonth(), 1);
}

/** Completed years from a "YYYY-MM-DD" birthdate to today, or null if blank/invalid. */
export function ageFrom(birthdate: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthdate);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const now = new Date();
  let age = now.getFullYear() - y;
  // Subtract a year if this year's birthday hasn't happened yet.
  if (now.getMonth() + 1 < mo || (now.getMonth() + 1 === mo && now.getDate() < d)) {
    age -= 1;
  }
  return age >= 0 && age < 150 ? age : null;
}
