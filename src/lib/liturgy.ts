import { addDays, compareISO, dayOfWeek, type ISODate } from './date';

/** Data Wielkanocy (kalendarz gregoriański, algorytm Meeusa/Jonesa/Butchera). */
export function easterDate(year: number): ISODate {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export interface MovableFeasts {
  popielec: ISODate;
  wielkanoc: ISODate;
  wniebowstapienie: ISODate;
  zesłanieDucha: ISODate;
  bozeCialo: ISODate;
}

/** Najważniejsze święta ruchome roku (wniebowstąpienie w czwartek, jak w kalendarzu polskim). */
export function movableFeasts(year: number): MovableFeasts {
  const easter = easterDate(year);
  return {
    popielec: addDays(easter, -46),
    wielkanoc: easter,
    wniebowstapienie: addDays(easter, 39),
    zesłanieDucha: addDays(easter, 49),
    bozeCialo: addDays(easter, 60),
  };
}

export type SeasonId = 'adwent' | 'boze-narodzenie' | 'wielki-post' | 'triduum' | 'wielkanoc' | 'zwykly';

export const SEASON_NAME: Record<SeasonId, string> = {
  adwent: 'Adwent',
  'boze-narodzenie': 'Okres Narodzenia Pańskiego',
  'wielki-post': 'Wielki Post',
  triduum: 'Triduum Paschalne',
  wielkanoc: 'Okres Wielkanocny',
  zwykly: 'Okres zwykły',
};

/** Pierwsza niedziela Adwentu: niedziela przypadająca 21-27 dni przed Bożym Narodzeniem. */
export function adventStart(year: number): ISODate {
  const christmas = `${year}-12-25`;
  const dow = dayOfWeek(christmas); // 0..6
  // czwarta niedziela Adwentu to ostatnia niedziela przed 25 XII (jeśli 25 XII to niedziela, to 18 XII)
  const fourth = addDays(christmas, -(dow === 0 ? 7 : dow));
  return addDays(fourth, -21);
}

/** Niedziela Chrztu Pańskiego: niedziela po 6 stycznia (uproszczenie: gdy 6 I to niedziela, następna). */
export function baptismOfTheLord(year: number): ISODate {
  const epiphany = `${year}-01-06`;
  const dow = dayOfWeek(epiphany);
  return addDays(epiphany, dow === 0 ? 7 : 7 - dow);
}

/** Okres liturgiczny dla daty (uproszczony, na potrzeby etykiety w serwisie). */
export function seasonFor(date: ISODate): SeasonId {
  const year = Number(date.slice(0, 4));
  const easter = easterDate(year);
  const ashWed = addDays(easter, -46);
  const holyThursday = addDays(easter, -3);
  const pentecost = addDays(easter, 49);

  if (compareISO(date, adventStart(year)) >= 0 && compareISO(date, `${year}-12-24`) <= 0) return 'adwent';
  if (compareISO(date, `${year}-12-25`) >= 0) return 'boze-narodzenie';
  if (compareISO(date, baptismOfTheLord(year)) <= 0) return 'boze-narodzenie';
  if (compareISO(date, ashWed) >= 0 && compareISO(date, holyThursday) < 0) return 'wielki-post';
  if (compareISO(date, holyThursday) >= 0 && compareISO(date, easter) < 0) return 'triduum';
  if (compareISO(date, easter) >= 0 && compareISO(date, pentecost) <= 0) return 'wielkanoc';
  return 'zwykly';
}

/** Niedziela rozpoczynająca tydzień (niedziela - sobota), do którego należy data. */
export function liturgicalWeekStart(date: ISODate): ISODate {
  return addDays(date, -dayOfWeek(date));
}

/**
 * Klucz tygodnia liturgicznego z uwzględnieniem Mszy wigilijnej: sobotni
 * wieczór należy już do następnej niedzieli.
 */
export function liturgicalWeekKey(date: ISODate, opts: { vigil?: boolean } = {}): ISODate {
  if (opts.vigil && dayOfWeek(date) === 6) return addDays(date, 1);
  return liturgicalWeekStart(date);
}

export function weekRange(date: ISODate): { start: ISODate; end: ISODate } {
  const start = liturgicalWeekStart(date);
  return { start, end: addDays(start, 6) };
}

export interface WeekGroup<T> {
  start: ISODate;
  end: ISODate;
  items: T[];
}

/** Grupuje pozycje po tygodniach (niedziela-sobota), tygodnie rosnąco, pozycje po dacie. */
export function groupByLiturgicalWeek<T>(
  items: T[],
  getDate: (item: T) => ISODate,
  isVigil: (item: T) => boolean = () => false,
): WeekGroup<T>[] {
  const map = new Map<ISODate, T[]>();
  for (const item of items) {
    const key = liturgicalWeekKey(getDate(item), { vigil: isVigil(item) });
    const list = map.get(key);
    if (list) list.push(item);
    else map.set(key, [item]);
  }
  return [...map.entries()]
    .sort(([a], [b]) => compareISO(a, b))
    .map(([start, list]) => ({
      start,
      end: addDays(start, 6),
      items: list.sort((x, y) => compareISO(getDate(x), getDate(y))),
    }));
}
