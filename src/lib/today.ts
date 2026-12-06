import { addDays, formatDatePL, prettyTime, type LocalNow } from './date';
import { nextMasses, scheduleForDate, type Interval, type Schedule } from './schedule';

export interface TodayMass {
  when: string;
  time: string;
  note: string;
}

export interface TodaySummary {
  dateLabel: string;
  masses: TodayMass[];
  confession: string;
  office: string;
  notes: string[];
}

const range = (i: Interval) => `${prettyTime(i.from)}–${prettyTime(i.to)}`;

/** Podsumowanie "na dziś" dla strony głównej. Używane na serwerze i w przeglądarce. */
export function todaySummary(schedule: Schedule, now: LocalNow, massLimit = 4): TodaySummary {
  const today = scheduleForDate(now.date, schedule);
  const tomorrow = addDays(now.date, 1);
  const masses = nextMasses(schedule, now, massLimit).map((m) => ({
    when: m.date === now.date ? 'Dziś' : m.date === tomorrow ? 'Jutro' : formatDatePL(m.date, 'weekdayDayMonth'),
    time: prettyTime(m.time),
    note: m.note ?? '',
  }));
  const notes = today.exceptions.map((e) => e.label);
  return {
    dateLabel: formatDatePL(now.date, 'long'),
    masses,
    confession: today.confessions.length
      ? today.confessions.map(range).join(' i ')
      : 'dziś bez stałych godzin (możliwa po umówieniu z kapłanem)',
    office: today.officeClosed
      ? 'dziś nieczynna (święto)'
      : today.office.length
        ? today.office.map(range).join(' i ')
        : 'dziś nieczynna',
    notes,
  };
}
