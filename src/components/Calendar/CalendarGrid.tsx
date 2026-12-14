import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { dayKey, ymd } from "../../lib/date";
import { WEEKDAYS, monthCells, monthOf, shiftMonth } from "./calendarMonth";
import styles from "./CalendarGrid.module.css";

interface Props {
  /** Selected day as "YYYY-MM-DD" (or "" for none). */
  selected: string;
  onSelect: (date: string) => void;
  /** Inclusive bounds as "YYYY-MM-DD"; days outside are disabled. */
  min?: string;
  max?: string;
}

/** Reusable month calendar: any day selectable (subject to min/max). The day
 *  keys are "YYYY-MM-DD" strings, which compare lexicographically by date. */
export default function CalendarGrid({ selected, onSelect, min, max }: Props) {
  const today = useMemo(() => new Date(), []);
  const [view, setView] = useState(() => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(selected);
    return m ? { year: +m[1], month: +m[2] - 1 } : monthOf(today);
  });

  const cells = useMemo(() => monthCells(view), [view]);

  const todayStr = dayKey(today);

  function moveMonth(delta: number) {
    setView((v) => shiftMonth(v, delta));
  }

  function shiftYear(delta: number) {
    setView((v) => ({ ...v, year: v.year + delta }));
  }

  return (
    <div className={styles.cal}>
      <div className={styles.header}>
        <div className={styles.navGroup}>
          <button
            type="button"
            className={styles.nav}
            onClick={() => shiftYear(-1)}
            aria-label="이전 해"
          >
            <ChevronsLeft size={18} />
          </button>
          <button
            type="button"
            className={styles.nav}
            onClick={() => moveMonth(-1)}
            aria-label="이전 달"
          >
            <ChevronLeft size={18} />
          </button>
        </div>
        <span className={styles.month}>
          {view.year}년 {view.month + 1}월
        </span>
        <div className={styles.navGroup}>
          <button
            type="button"
            className={styles.nav}
            onClick={() => moveMonth(1)}
            aria-label="다음 달"
          >
            <ChevronRight size={18} />
          </button>
          <button
            type="button"
            className={styles.nav}
            onClick={() => shiftYear(1)}
            aria-label="다음 해"
          >
            <ChevronsRight size={18} />
          </button>
        </div>
      </div>
      <div className={styles.grid}>
        {WEEKDAYS.map((w) => (
          <span key={w} className={styles.weekday}>
            {w}
          </span>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <span key={`b${i}`} />;
          const date = ymd(view.year, view.month, d);
          const disabled = (!!min && date < min) || (!!max && date > max);
          return (
            <button
              key={date}
              type="button"
              className={[
                styles.day,
                date === selected ? styles.selected : "",
                date === todayStr ? styles.today : "",
              ].join(" ")}
              disabled={disabled}
              onClick={() => onSelect(date)}
            >
              {d}
            </button>
          );
        })}
      </div>
    </div>
  );
}
