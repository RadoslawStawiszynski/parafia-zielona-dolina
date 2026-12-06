/**
 * Pomocnicze funkcje dat kalendarzowych. Daty przechowujemy jako teksty
 * "RRRR-MM-DD" i liczymy w UTC, dzięki czemu wynik nie zależy od strefy czasowej
 * maszyny budującej stronę ani od czasu letniego.
 */
export type ISODate = string;

export const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isISODate(s: string): boolean {
  if (!ISO_RE.test(s)) return false;
  const d = toUTC(s);
  return toISO(d) === s;
}

export function toUTC(iso: ISODate): Date {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d));
}

export function toISO(d: Date): ISODate {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: ISODate, n: number): ISODate {
  const d = toUTC(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toISO(d);
}

/** 0 = niedziela ... 6 = sobota */
export function dayOfWeek(iso: ISODate): number {
  return toUTC(iso).getUTCDay();
}

export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((toUTC(b).getTime() - toUTC(a).getTime()) / 86_400_000);
}

export function compareISO(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export const WEEKDAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const WEEKDAY_PL: Record<Weekday, string> = {
  sunday: 'niedziela',
  monday: 'poniedziałek',
  tuesday: 'wtorek',
  wednesday: 'środa',
  thursday: 'czwartek',
  friday: 'piątek',
  saturday: 'sobota',
};

export function weekdayOf(iso: ISODate): Weekday {
  return WEEKDAYS[dayOfWeek(iso)] as Weekday;
}

export type DateStyle = 'long' | 'medium' | 'short' | 'dayMonth' | 'monthYear' | 'weekdayDayMonth';

export function formatDatePL(iso: ISODate, style: DateStyle = 'long'): string {
  const d = toUTC(iso);
  const opts: Record<DateStyle, Intl.DateTimeFormatOptions> = {
    long: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
    medium: { day: 'numeric', month: 'long', year: 'numeric' },
    short: { day: 'numeric', month: 'short' },
    dayMonth: { day: 'numeric', month: 'long' },
    monthYear: { month: 'long', year: 'numeric' },
    weekdayDayMonth: { weekday: 'long', day: 'numeric', month: 'long' },
  };
  return new Intl.DateTimeFormat('pl-PL', { ...opts[style], timeZone: 'UTC' }).format(d);
}

export interface LocalNow {
  date: ISODate;
  /** minuty od północy czasu lokalnego */
  minutes: number;
}

/** Aktualna data i godzina w danej strefie (domyślnie Europe/Warsaw). */
export function localNow(now: Date = new Date(), timeZone = 'Europe/Warsaw'): LocalNow {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '0';
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
  };
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number) as [number, number];
  return h * 60 + m;
}

/** "7:30" i "07:30" -> "7:30" (bez zera wiodącego, czytelniej dla seniorów) */
export function prettyTime(t: string): string {
  const [h, m] = t.split(':') as [string, string];
  return `${Number(h)}:${m}`;
}
