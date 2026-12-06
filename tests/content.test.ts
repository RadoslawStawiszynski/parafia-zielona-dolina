import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'js-yaml';
import { WEEKDAYS, addDays, compareISO, dayOfWeek } from '../src/lib/date';
import { mszeSchema } from '../src/lib/schemas';
import { scheduleForDate } from '../src/lib/schedule';

const root = join(__dirname, '..', 'src', 'content');
const files = (dir: string, ext: string) =>
  readdirSync(join(root, dir))
    .filter((f) => f.endsWith(ext))
    .map((f) => ({ name: f, path: join(root, dir, f) }));

const readYaml = (path: string) => load(readFileSync(path, 'utf8')) as Record<string, unknown>;
function readFrontmatter(path: string): Record<string, unknown> {
  const m = /^---\n([\s\S]*?)\n---/.exec(readFileSync(path, 'utf8'));
  if (!m) throw new Error(`Brak front-matter: ${path}`);
  return load(m[1] ?? '') as Record<string, unknown>;
}
const iso = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v));

describe('spójność treści', () => {
  const schedule = mszeSchema.parse(readYaml(join(root, 'ustawienia', 'msze.yaml')));

  it('msze.yaml przechodzi walidację schematu', () => {
    expect(WEEKDAYS.every((d) => Array.isArray(schedule.masses[d]))).toBe(true);
    expect(schedule.exceptions.length).toBeGreaterThan(5);
  });

  it('wyjątki mają poprawne zakresy dat', () => {
    for (const ex of schedule.exceptions) {
      if (ex.from && ex.to) expect(compareISO(ex.from, ex.to), ex.label).toBeLessThanOrEqual(0);
    }
  });

  it('każdy plik Markdown ma poprawny front-matter YAML', () => {
    for (const dir of ['ogloszenia', 'wydarzenia', 'sakramenty', 'wspolnoty', 'duszpasterze', 'pielgrzymki']) {
      for (const f of files(dir, '.md')) expect(() => readFrontmatter(f.path), `${dir}/${f.name}`).not.toThrow();
    }
  });

  it('ogłoszenia są na niedziele, a nazwa pliku zgadza się z datą', () => {
    for (const f of files('ogloszenia', '.md')) {
      const date = iso(readFrontmatter(f.path)['date']);
      expect(f.name, f.name).toBe(`${date}.md`);
      expect(dayOfWeek(date), f.name).toBe(0);
    }
  });

  it('intencje: tydzień od niedzieli, 7 dni, godziny zgodne z porządkiem Mszy', () => {
    const list = files('intencje', '.yaml');
    expect(list.length).toBeGreaterThan(0);
    for (const f of list) {
      const w = readYaml(f.path) as { weekOf: unknown; days: { date: unknown; masses: { time: string }[] }[] };
      const start = iso(w.weekOf);
      expect(f.name).toBe(`${start}.yaml`);
      expect(dayOfWeek(start)).toBe(0);
      expect(w.days.map((d) => iso(d.date))).toEqual(Array.from({ length: 7 }, (_, i) => addDays(start, i)));
      for (const d of w.days) {
        const expected = scheduleForDate(iso(d.date), schedule).masses.map((m) => m.time);
        expect(d.masses.map((m) => m.time), `${f.name} ${iso(d.date)}`).toEqual(expected);
      }
    }
  });

  it('wydarzenia: koniec nie przed początkiem; pielgrzymki: zapisy przed wyjazdem', () => {
    for (const f of files('wydarzenia', '.md')) {
      const d = readFrontmatter(f.path);
      if (d['endDate']) expect(compareISO(iso(d['date']), iso(d['endDate'])), f.name).toBeLessThanOrEqual(0);
    }
    for (const f of files('pielgrzymki', '.md')) {
      const d = readFrontmatter(f.path);
      expect(compareISO(iso(d['deadline']), iso(d['date'])), f.name).toBeLessThan(0);
    }
  });

  it('konto bankowe w demo jest wyraźnie fikcyjne (same zera)', () => {
    const p = readYaml(join(root, 'ustawienia', 'parafia.yaml')) as { bank: { account: string } };
    expect(p.bank.account.replace(/\D/g, '')).toMatch(/^0+$/);
  });
});
