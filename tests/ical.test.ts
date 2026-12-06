import { describe, expect, it } from 'vitest';
import { buildIcs, escapeText, foldLine } from '../src/lib/ical';

const now = new Date('2026-12-06T10:00:00Z');

describe('iCalendar', () => {
  it('escapuje znaki specjalne', () => {
    expect(escapeText('a, b; c\\d\ne')).toBe('a\\, b\\; c\\\\d\\ne');
  });

  it('składa długie linie na 75 oktetów i nie rozcina polskich znaków', () => {
    const line = 'SUMMARY:' + 'zażółć gęślą jaźń '.repeat(10);
    const folded = foldLine(line);
    const enc = new TextEncoder();
    for (const part of folded.split('\r\n')) expect(enc.encode(part).length).toBeLessThanOrEqual(75);
    expect(folded.replace(/\r\n /g, '')).toBe(line);
  });

  it('buduje wydarzenie z godziną w strefie Europe/Warsaw', () => {
    const ics = buildIcs([{ uid: 'a@x', title: 'Opłatek, parafialny', date: '2027-01-10', time: '15:00', location: 'Salka' }], {
      calendarName: 'Test',
      now,
    });
    expect(ics).toContain('BEGIN:VTIMEZONE');
    expect(ics).toContain('DTSTART;TZID=Europe/Warsaw:20270110T150000');
    expect(ics).toContain('DTEND;TZID=Europe/Warsaw:20270110T160000'); // domyślnie 1 h
    expect(ics).toContain('SUMMARY:Opłatek\\, parafialny');
    expect(ics).toContain('DTSTAMP:20261206T100000Z');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.split('\r\n').every((l) => !l.includes('\n'))).toBe(true);
  });

  it('przenosi koniec przez północ', () => {
    const ics = buildIcs([{ uid: 'b@x', title: 'Czuwanie', date: '2027-03-26', time: '23:30' }], { calendarName: 'T', now });
    expect(ics).toContain('DTEND;TZID=Europe/Warsaw:20270327T003000');
  });

  it('wydarzenie całodniowe ma wyłączny DTEND', () => {
    const ics = buildIcs([{ uid: 'c@x', title: 'Pielgrzymka', date: '2027-09-10', endDate: '2027-09-12' }], { calendarName: 'T', now });
    expect(ics).toContain('DTSTART;VALUE=DATE:20270910');
    expect(ics).toContain('DTEND;VALUE=DATE:20270913');
    expect(ics).not.toContain('VTIMEZONE');
  });

  it('jest deterministyczny', () => {
    const ev = [{ uid: 'd@x', title: 'X', date: '2027-01-01' }];
    expect(buildIcs(ev, { calendarName: 'T', now })).toBe(buildIcs(ev, { calendarName: 'T', now }));
  });
});
