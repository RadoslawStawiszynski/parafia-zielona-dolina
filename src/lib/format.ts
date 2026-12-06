import { formatDatePL, prettyTime, type ISODate } from './date';

export function dateRange(from: ISODate, to?: ISODate): string {
  if (!to || to === from) return formatDatePL(from, 'long');
  const a = new Date(`${from}T00:00:00Z`);
  const b = new Date(`${to}T00:00:00Z`);
  if (a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear()) {
    const month = new Intl.DateTimeFormat('pl-PL', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(b);
    return `${a.getUTCDate()}-${b.getUTCDate()} ${month}`;
  }
  return `${formatDatePL(from, 'medium')} - ${formatDatePL(to, 'medium')}`;
}

export function timeRange(time?: string, endTime?: string): string {
  if (!time) return 'cały dzień';
  return endTime ? `${prettyTime(time)}-${prettyTime(endTime)}` : prettyTime(time);
}

export function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14) ? few : many;
}
