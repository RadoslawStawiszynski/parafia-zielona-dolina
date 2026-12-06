import { describe, expect, it } from 'vitest';
import {
  adventStart,
  baptismOfTheLord,
  easterDate,
  groupByLiturgicalWeek,
  liturgicalWeekKey,
  liturgicalWeekStart,
  movableFeasts,
  seasonFor,
  weekRange,
} from '../src/lib/liturgy';
import { dayOfWeek } from '../src/lib/date';

describe('Wielkanoc i święta ruchome', () => {
  it('zgadza się ze znanymi datami', () => {
    expect(easterDate(2024)).toBe('2024-03-31');
    expect(easterDate(2025)).toBe('2025-04-20');
    expect(easterDate(2026)).toBe('2026-04-05');
    expect(easterDate(2027)).toBe('2027-03-28');
  });
  it('liczy Boże Ciało, Popielec, Zesłanie Ducha Świętego', () => {
    expect(movableFeasts(2026)).toMatchObject({
      popielec: '2026-02-18',
      zesłanieDucha: '2026-05-24',
      bozeCialo: '2026-06-04',
    });
    expect(movableFeasts(2027).bozeCialo).toBe('2027-05-27');
    expect(dayOfWeek(movableFeasts(2027).bozeCialo)).toBe(4); // czwartek
  });
});

describe('Adwent i okresy', () => {
  it('pierwsza niedziela Adwentu to niedziela 22-28 listopada lub 29 XI-3 XII', () => {
    for (const y of [2024, 2025, 2026, 2027, 2028]) {
      const a = adventStart(y);
      expect(dayOfWeek(a)).toBe(0);
    }
    expect(adventStart(2026)).toBe('2026-11-29');
    expect(adventStart(2025)).toBe('2025-11-30');
    expect(adventStart(2022)).toBe('2022-11-27'); // 25 XII w niedzielę
  });
  it('Chrzest Pański', () => {
    expect(baptismOfTheLord(2027)).toBe('2027-01-10');
    expect(baptismOfTheLord(2026)).toBe('2026-01-11');
  });
  it('rozpoznaje okres liturgiczny', () => {
    expect(seasonFor('2026-12-06')).toBe('adwent');
    expect(seasonFor('2026-12-25')).toBe('boze-narodzenie');
    expect(seasonFor('2027-01-05')).toBe('boze-narodzenie');
    expect(seasonFor('2027-01-20')).toBe('zwykly');
    expect(seasonFor('2027-02-10')).toBe('wielki-post');
    expect(seasonFor('2027-03-26')).toBe('triduum');
    expect(seasonFor('2027-03-28')).toBe('wielkanoc');
    expect(seasonFor('2027-05-16')).toBe('wielkanoc');
    expect(seasonFor('2027-05-17')).toBe('zwykly');
    expect(seasonFor('2026-11-22')).toBe('zwykly');
  });
});

describe('tygodnie liturgiczne', () => {
  it('tydzień zaczyna się w niedzielę', () => {
    expect(liturgicalWeekStart('2026-12-06')).toBe('2026-12-06');
    expect(liturgicalWeekStart('2026-12-12')).toBe('2026-12-06');
    expect(liturgicalWeekStart('2026-12-13')).toBe('2026-12-13');
    expect(weekRange('2026-12-09')).toEqual({ start: '2026-12-06', end: '2026-12-12' });
  });
  it('sobotnia Msza wigilijna należy do następnej niedzieli', () => {
    expect(liturgicalWeekKey('2026-12-12')).toBe('2026-12-06');
    expect(liturgicalWeekKey('2026-12-12', { vigil: true })).toBe('2026-12-13');
    expect(liturgicalWeekKey('2026-12-11', { vigil: true })).toBe('2026-12-06');
  });
  it('grupuje i sortuje', () => {
    const items = [
      { d: '2026-12-13', v: false },
      { d: '2026-12-12', v: true },
      { d: '2026-12-07', v: false },
      { d: '2026-12-06', v: false },
      { d: '2026-12-12', v: false },
    ];
    const g = groupByLiturgicalWeek(items, (i) => i.d, (i) => i.v);
    expect(g.map((x) => x.start)).toEqual(['2026-12-06', '2026-12-13']);
    expect(g[0]?.items.map((i) => i.d)).toEqual(['2026-12-06', '2026-12-07', '2026-12-12']);
    expect(g[1]?.items.map((i) => i.d)).toEqual(['2026-12-12', '2026-12-13']);
    expect(g[0]?.end).toBe('2026-12-12');
  });
});
