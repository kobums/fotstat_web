import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { dayKey, ymd } from "../../lib/date";
import { WEEKDAYS, monthCells, monthOf, shiftMonth } from "./calendarMonth";
import styles from "./Calendar.module.css";

export interface DayMatch {
  /** Match time, e.g. "19:00". */
  time: string;
  /** Opponent team name. */
  away: string;
}

interface Props {
  /** Dates with a match, as "YYYY-MM-DD". */
  marked: Set<string>;
  /** Per-day match summaries keyed by "YYYY-MM-DD", rendered inline in each cell. */
  info?: Map<string, DayMatch[]>;
  /** Per-day training times keyed by "YYYY-MM-DD" (e.g. "19:00"). 해당 날짜는
   *  경기와 구분되는 훈련 마커가 붙고 선택 가능해진다. */
  trainings?: Map<string, string[]>;
  /** Opt-in: recurring player-birthday days as "MM-DD" (yearly, any year).
   *  Matching cells get a small cake marker and become selectable. */
  birthdays?: Set<string>;
  selected: string;
  onSelect: (date: string) => void;
}

export default function Calendar({
  marked,
  info,
  trainings,
  birthdays,
  selected,
  onSelect,
}: Props) {
  const today = useMemo(() => new Date(), []);
  const [view, setView] = useState(() => monthOf(today));

  const cells = useMemo(() => monthCells(view), [view]);

  const todayStr = dayKey(today);

  function shift(delta: number) {
    setView((v) => shiftMonth(v, delta));
  }

  return (
    <div className={styles.cal}>
      <div className={styles.header}>
        <button className={styles.nav} onClick={() => shift(-1)} aria-label="이전 달">
          <ChevronLeft size={18} />
        </button>
        <span className={styles.month}>
          {view.year}년 {view.month + 1}월
        </span>
        <button className={styles.nav} onClick={() => shift(1)} aria-label="다음 달">
          <ChevronRight size={18} />
        </button>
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
          const has = marked.has(date);
          const dayTrainings = trainings?.get(date);
          const hasTraining = !!dayTrainings && dayTrainings.length > 0;
          const isBirthday = !!birthdays?.has(date.slice(5));
          const clickable = has || hasTraining || isBirthday;
          const dayInfo = has ? info?.get(date) : undefined;
          const hasEvents = !!dayInfo && dayInfo.length > 0;
          const cls = [
            styles.day,
            has ? styles.has : "",
            hasTraining ? styles.trainingDay : "",
            isBirthday ? styles.bdayDay : "",
            date === selected ? styles.selected : "",
            date === todayStr ? styles.today : "",
          ].join(" ");
          return (
            <button
              key={date}
              className={cls}
              onClick={() =>
                onSelect(clickable && selected === date ? "" : date)
              }
              disabled={!clickable}
            >
              <span className={styles.num}>{d}</span>
              {isBirthday && (
                <span className={styles.bday} aria-label="선수 생일">
                  🎂
                </span>
              )}
              {has && !hasEvents && <span className={styles.dot} />}
              {(hasEvents || hasTraining) && (
                <span className={styles.events}>
                  {dayInfo?.map((m, j) => (
                    <span key={`${m.time}-${m.away}-${j}`} className={styles.event}>
                      <span className={styles.eventTime}>{m.time}</span>
                      <span className={styles.eventAway}>{m.away}</span>
                    </span>
                  ))}
                  {dayTrainings?.map((time, j) => (
                    <span key={`t${time}-${j}`} className={`${styles.event} ${styles.trainingEvent}`}>
                      <span className={styles.eventTime}>{time}</span>
                      <span className={styles.eventAway}>훈련</span>
                    </span>
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
