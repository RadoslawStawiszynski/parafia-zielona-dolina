import {
  addDays,
  compareISO,
  diffDays,
  timeToMinutes,
  weekdayOf,
  type ISODate,
  type LocalNow,
  type Weekday,
} from './date';

export interface MassTime {
  /** "HH:MM" */
  time: string;
  note?: string | undefined;
  /** Msza niedzielna odprawiana w sobotę wieczorem */
  vigil?: boolean | undefined;
}

export interface Interval {
  from: string;
  to: string;
  place?: string | undefined;
  note?: string | undefined;
}

export interface ScheduleException {
  label: string;
  /** pojedynczy dzień ... */
  date?: ISODate | undefined;
  /** ... albo zakres włącznie */
  from?: ISODate | undefined;
  to?: ISODate | undefined;
  /** zawęża zakres do wybranych dni tygodnia */
  weekdays?: Weekday[] | undefined;
  /** replace: zastępuje Msze; add: dopisuje; remove: usuwa wskazane godziny */
  mode: 'replace' | 'add' | 'remove';
  masses?: MassTime[] | undefined;
  remove?: string[] | undefined;
  confessions?: Interval[] | undefined;
  /** true: w ten dzień nie ma spowiedzi poza wymienionymi w `confessions` */
  noConfessions?: boolean | undefined;
  office?: Interval[] | undefined;
  officeClosed?: boolean | undefined;
  note?: string | undefined;
}

export type WeekPlan<T> = Record<Weekday, T[]>;

export interface Schedule {
  masses: WeekPlan<MassTime>;
  confessions: WeekPlan<Interval>;
  office: WeekPlan<Interval>;
  exceptions: ScheduleException[];
}

export interface DaySchedule {
  date: ISODate;
  weekday: Weekday;
  masses: MassTime[];
  confessions: Interval[];
  office: Interval[];
  officeClosed: boolean;
  /** wyjątki, które zadziałały w tym dniu */
  exceptions: ScheduleException[];
}

export function exceptionCovers(ex: ScheduleException, date: ISODate): boolean {
  const from = ex.date ?? ex.from;
  const to = ex.date ?? ex.to ?? ex.from;
  if (!from || !to) return false;
  if (compareISO(date, from) < 0 || compareISO(date, to) > 0) return false;
  if (ex.weekdays && ex.weekdays.length > 0 && !ex.weekdays.includes(weekdayOf(date))) return false;
  return true;
}

const byTime = <T extends { time: string }>(a: T, b: T) => timeToMinutes(a.time) - timeToMinutes(b.time);
const byFrom = <T extends { from: string }>(a: T, b: T) => timeToMinutes(a.from) - timeToMinutes(b.from);

/**
 * Porządek na konkretny dzień: bazowy plan tygodnia + wyjątki (w kolejności
 * zapisu w pliku; późniejszy wyjątek działa na wynik wcześniejszych).
 */
export function scheduleForDate(date: ISODate, schedule: Schedule): DaySchedule {
  const weekday = weekdayOf(date);
  let masses = [...schedule.masses[weekday]];
  let confessions = [...schedule.confessions[weekday]];
  let office = [...schedule.office[weekday]];
  let officeClosed = false;
  const applied: ScheduleException[] = [];

  for (const ex of schedule.exceptions) {
    if (!exceptionCovers(ex, date)) continue;
    applied.push(ex);
    if (ex.mode === 'replace') masses = [...(ex.masses ?? [])];
    else if (ex.mode === 'add') {
      const have = new Set(masses.map((m) => m.time));
      masses = [...masses, ...(ex.masses ?? []).filter((m) => !have.has(m.time))];
    } else if (ex.mode === 'remove') {
      const drop = new Set(ex.remove ?? []);
      masses = masses.filter((m) => !drop.has(m.time));
    }
    if (ex.confessions) confessions = [...ex.confessions];
    else if (ex.noConfessions) confessions = [];
    if (ex.office) office = [...ex.office];
    if (ex.officeClosed) {
      officeClosed = true;
      office = [];
    }
  }

  return {
    date,
    weekday,
    masses: masses.sort(byTime),
    confessions: confessions.sort(byFrom),
    office: office.sort(byFrom),
    officeClosed,
    exceptions: applied,
  };
}

export interface UpcomingMass extends MassTime {
  date: ISODate;
  isToday: boolean;
  /** etykiety wyjątków obowiązujących w tym dniu */
  labels: string[];
}

/** Najbliższe Msze od podanej chwili (dziś po bieżącej godzinie, potem kolejne dni). */
export function nextMasses(schedule: Schedule, now: LocalNow, limit = 4, horizonDays = 14): UpcomingMass[] {
  const out: UpcomingMass[] = [];
  for (let i = 0; i <= horizonDays && out.length < limit; i++) {
    const date = addDays(now.date, i);
    const day = scheduleForDate(date, schedule);
    for (const m of day.masses) {
      if (i === 0 && timeToMinutes(m.time) < now.minutes) continue;
      out.push({ ...m, date, isToday: i === 0, labels: day.exceptions.map((e) => e.label) });
      if (out.length >= limit) break;
    }
  }
  return out;
}

export interface UpcomingException {
  exception: ScheduleException;
  from: ISODate;
  to: ISODate;
}

/** Wyjątki dotykające okna [from, from + days], posortowane po dacie początkowej. */
export function upcomingExceptions(schedule: Schedule, from: ISODate, days = 90): UpcomingException[] {
  const end = addDays(from, days);
  return schedule.exceptions
    .map((exception) => {
      const s = exception.date ?? exception.from;
      const e = exception.date ?? exception.to ?? exception.from;
      return s && e ? { exception, from: s, to: e } : null;
    })
    .filter((x): x is UpcomingException => x !== null)
    .filter((x) => compareISO(x.to, from) >= 0 && compareISO(x.from, end) <= 0)
    .sort((a, b) => compareISO(a.from, b.from) || diffDays(a.to, b.to));
}
