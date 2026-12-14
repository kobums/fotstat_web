// Month-grid math shared by the home Calendar and the picker CalendarGrid.
// Day keys come from lib/date `ymd`/`dayKey` ("YYYY-MM-DD"), which compare
// lexicographically by date.

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** A displayed month: full year + 0-indexed month. */
export interface MonthView {
  year: number;
  month: number;
}

/** The month containing `d`. */
export function monthOf(d: Date): MonthView {
  return { year: d.getFullYear(), month: d.getMonth() };
}

/** Grid cells for `view`: leading `null` blanks up to the first weekday, then
 *  the day numbers 1..N. */
export function monthCells(view: MonthView): (number | null)[] {
  const first = new Date(view.year, view.month, 1).getDay();
  const days = new Date(view.year, view.month + 1, 0).getDate();
  const out: (number | null)[] = [];
  for (let i = 0; i < first; i++) out.push(null);
  for (let d = 1; d <= days; d++) out.push(d);
  return out;
}

/** `view` moved by `delta` months, wrapping the year. */
export function shiftMonth(view: MonthView, delta: number): MonthView {
  const m = view.month + delta;
  return { year: view.year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 };
}
