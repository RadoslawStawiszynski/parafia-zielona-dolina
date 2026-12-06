import { addDays, type ISODate } from './date';

export interface IcsEvent {
  uid: string;
  title: string;
  date: ISODate;
  /** ostatni dzień wydarzenia wielodniowego (włącznie) */
  endDate?: ISODate | undefined;
  /** "HH:MM"; brak = wydarzenie całodniowe */
  time?: string | undefined;
  endTime?: string | undefined;
  location?: string | undefined;
  description?: string | undefined;
  url?: string | undefined;
}

export interface IcsOptions {
  calendarName: string;
  prodId?: string;
  /** moment generowania (DTSTAMP); wstrzykiwany, by wynik był deterministyczny */
  now: Date;
  timeZone?: string;
}

const CRLF = '\r\n';

export function escapeText(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** Składanie linii do 75 oktetów (RFC 5545 §3.1), bez przecinania znaków UTF-8. */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let cur = '';
  let curBytes = 0;
  let limit = 75;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (curBytes + b > limit) {
      parts.push(cur);
      cur = '';
      curBytes = 0;
      limit = 74; // kontynuacja zaczyna się spacją
    }
    cur += ch;
    curBytes += b;
  }
  parts.push(cur);
  return parts.join(CRLF + ' ');
}

const compactDate = (iso: ISODate) => iso.replaceAll('-', '');
const compactTime = (t: string) => `${t.replace(':', '')}00`;

function stamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

const VTIMEZONE_WARSAW = [
  'BEGIN:VTIMEZONE',
  'TZID:Europe/Warsaw',
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:+0100',
  'TZOFFSETTO:+0200',
  'TZNAME:CEST',
  'DTSTART:19700329T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:+0200',
  'TZOFFSETTO:+0100',
  'TZNAME:CET',
  'DTSTART:19701025T030000',
  'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
];

function addMinutes(date: ISODate, time: string, minutes: number): { date: ISODate; time: string } {
  const [h, m] = time.split(':').map(Number) as [number, number];
  const total = h * 60 + m + minutes;
  const dayShift = Math.floor(total / 1440);
  const rem = ((total % 1440) + 1440) % 1440;
  return {
    date: addDays(date, dayShift),
    time: `${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}`,
  };
}

export function buildIcs(events: IcsEvent[], opts: IcsOptions): string {
  const tz = opts.timeZone ?? 'Europe/Warsaw';
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${opts.prodId ?? '-//Parafia Zielona Dolina//Kalendarz//PL'}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(opts.calendarName)}`,
    `X-WR-TIMEZONE:${tz}`,
  ];
  if (events.some((e) => e.time) && tz === 'Europe/Warsaw') lines.push(...VTIMEZONE_WARSAW);

  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:${e.uid}`, `DTSTAMP:${stamp(opts.now)}`);
    if (e.time) {
      const start = `${compactDate(e.date)}T${compactTime(e.time)}`;
      const lastDay = e.endDate ?? e.date;
      const end = e.endTime
        ? { date: lastDay, time: e.endTime }
        : addMinutes(lastDay, e.time, 60);
      lines.push(
        `DTSTART;TZID=${tz}:${start}`,
        `DTEND;TZID=${tz}:${compactDate(end.date)}T${compactTime(end.time)}`,
      );
    } else {
      // DTEND w wydarzeniach całodniowych jest wyłączny
      lines.push(
        `DTSTART;VALUE=DATE:${compactDate(e.date)}`,
        `DTEND;VALUE=DATE:${compactDate(addDays(e.endDate ?? e.date, 1))}`,
      );
    }
    lines.push(`SUMMARY:${escapeText(e.title)}`);
    if (e.location) lines.push(`LOCATION:${escapeText(e.location)}`);
    if (e.description) lines.push(`DESCRIPTION:${escapeText(e.description)}`);
    if (e.url) lines.push(`URL:${e.url}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join(CRLF) + CRLF;
}
