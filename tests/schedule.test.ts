import { describe, expect, it } from 'vitest';
import { nextMasses, scheduleForDate, upcomingExceptions, type Schedule } from '../src/lib/schedule';
import { localNow } from '../src/lib/date';

const empty = { sunday: [], monday: [], tuesday: [], wednesday: [], thursday: [], friday: [], saturday: [] };

const schedule: Schedule = {
  masses: {
    ...empty,
    monday: [{ time: '06:30' }, { time: '18:00' }],
    tuesday: [{ time: '06:30' }, { time: '18:00' }],
    saturday: [{ time: '18:00', vigil: true }],
    sunday: [{ time: '09:00' }, { time: '07:30' }, { time: '18:00' }],
  },
  confessions: { ...empty, monday: [{ from: '17:30', to: '18:00' }] },
  office: { ...empty, monday: [{ from: '16:00', to: '17:30' }] },
  exceptions: [
    { label: 'Roraty', from: '2026-12-01', to: '2026-12-23', weekdays: ['monday', 'tuesday'], mode: 'replace', masses: [{ time: '06:00', note: 'Roraty' }, { time: '18:00' }] },
    { label: 'Boże Narodzenie', date: '2026-12-25', mode: 'replace', masses: [{ time: '10:00' }, { time: '12:00' }], officeClosed: true, noConfessions: true },
    { label: 'Dodatkowa', date: '2026-12-07', mode: 'add', masses: [{ time: '20:00' }, { time: '18:00' }] },
    { label: 'Urlop wikarego', date: '2026-12-14', mode: 'remove', remove: ['06:30', '06:00'] },
  ],
};

describe('scheduleForDate', () => {
  it('używa planu tygodnia bez wyjątków i sortuje godziny', () => {
    const d = scheduleForDate('2026-11-29', schedule); // niedziela
    expect(d.masses.map((m) => m.time)).toEqual(['07:30', '09:00', '18:00']);
    expect(d.exceptions).toHaveLength(0);
  });

  it('stosuje wyjątek zakresowy z filtrem dni tygodnia', () => {
    const mon = scheduleForDate('2026-12-07', schedule);
    expect(mon.masses[0]).toMatchObject({ time: '06:00', note: 'Roraty' });
    const sat = scheduleForDate('2026-12-05', schedule);
    expect(sat.masses).toHaveLength(1); // sobota poza filtrem
    expect(sat.exceptions).toHaveLength(0);
  });

  it('tryb add dopisuje bez duplikowania godzin', () => {
    const d = scheduleForDate('2026-12-07', schedule);
    expect(d.masses.map((m) => m.time)).toEqual(['06:00', '18:00', '20:00']);
  });

  it('tryb remove usuwa wskazane godziny po wcześniejszych wyjątkach', () => {
    const d = scheduleForDate('2026-12-14', schedule);
    expect(d.masses.map((m) => m.time)).toEqual(['18:00']);
  });

  it('święto zamyka kancelarię i spowiedź', () => {
    const d = scheduleForDate('2026-12-25', schedule);
    expect(d.masses.map((m) => m.time)).toEqual(['10:00', '12:00']);
    expect(d.officeClosed).toBe(true);
    expect(d.office).toEqual([]);
    expect(d.confessions).toEqual([]);
  });

  it('zwykły poniedziałek ma spowiedź i kancelarię', () => {
    const d = scheduleForDate('2027-02-01', schedule);
    expect(d.confessions).toHaveLength(1);
    expect(d.office).toHaveLength(1);
    expect(d.officeClosed).toBe(false);
  });
});

describe('nextMasses', () => {
  it('pomija Msze, które już były dziś', () => {
    const r = nextMasses(schedule, { date: '2026-11-29', minutes: 8 * 60 }, 2);
    expect(r.map((m) => `${m.date} ${m.time}`)).toEqual(['2026-11-29 09:00', '2026-11-29 18:00']);
    expect(r[0]?.isToday).toBe(true);
  });

  it('przechodzi na kolejne dni, gdy dziś nic nie zostało', () => {
    const r = nextMasses(schedule, { date: '2026-11-29', minutes: 19 * 60 }, 2);
    expect(r[0]).toMatchObject({ date: '2026-11-30', time: '06:30', isToday: false });
  });

  it('nie zawiesza się, gdy nie ma żadnych Mszy w horyzoncie', () => {
    const none: Schedule = { ...schedule, masses: { ...empty }, exceptions: [] };
    expect(nextMasses(none, { date: '2026-11-29', minutes: 0 })).toEqual([]);
  });
});

describe('upcomingExceptions', () => {
  it('zwraca tylko wyjątki w oknie, posortowane', () => {
    const r = upcomingExceptions(schedule, '2026-12-10', 20);
    expect(r.map((x) => x.exception.label)).toEqual(['Roraty', 'Urlop wikarego', 'Boże Narodzenie']);
  });
  it('pomija wyjątki zakończone', () => {
    expect(upcomingExceptions(schedule, '2027-01-01', 10)).toEqual([]);
  });
});

describe('localNow', () => {
  it('przelicza chwilę UTC na czas Europe/Warsaw (zima i lato)', () => {
    expect(localNow(new Date('2026-12-06T22:30:00Z'))).toEqual({ date: '2026-12-06', minutes: 23 * 60 + 30 });
    expect(localNow(new Date('2026-12-06T23:30:00Z'))).toEqual({ date: '2026-12-07', minutes: 30 });
    expect(localNow(new Date('2026-07-01T10:00:00Z'))).toEqual({ date: '2026-07-01', minutes: 12 * 60 });
  });
});

import { todaySummary } from '../src/lib/today';

describe('todaySummary', () => {
  it('opisuje dzień ze spowiedzią i kancelarią', () => {
    const s = todaySummary(schedule, { date: '2027-02-01', minutes: 5 * 60 }, 2);
    expect(s.masses.map((m) => `${m.when} ${m.time}`)).toEqual(['Dziś 6:30', 'Dziś 18:00']);
    expect(s.confession).toBe('17:30–18:00');
    expect(s.office).toBe('16:00–17:30');
  });
  it('w święto kancelaria jest nieczynna i jest informacja o wyjątku', () => {
    const s = todaySummary(schedule, { date: '2026-12-25', minutes: 0 }, 2);
    expect(s.office).toContain('nieczynna');
    expect(s.notes).toEqual(['Boże Narodzenie']);
    expect(s.confession).toContain('bez stałych');
  });
  it('po ostatniej Mszy pokazuje jutro', () => {
    const s = todaySummary(schedule, { date: '2027-02-01', minutes: 20 * 60 }, 1);
    expect(s.masses[0]?.when).toBe('Jutro');
  });
});
