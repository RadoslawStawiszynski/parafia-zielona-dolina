import { getCollection, getEntry } from 'astro:content';
import { compareISO, localNow, type ISODate } from './date';
import type { Schedule } from './schedule';

/** Adres z uwzględnieniem prefiksu wdrożenia (BASE_PATH). */
export function href(path = '/'): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  if (/^(https?:|mailto:|tel:|#)/.test(path)) return path;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export function absoluteUrl(path: string): string {
  return new URL(href(path), import.meta.env.SITE).toString();
}

/**
 * Data odniesienia dla treści "na dziś". Domyślnie bieżący dzień w Warszawie;
 * zmienna REFERENCE_DATE (RRRR-MM-DD) zamraża ją, np. dla stabilnego demo.
 */
export function buildToday(): ISODate {
  const fixed = process.env.REFERENCE_DATE;
  return fixed && /^\d{4}-\d{2}-\d{2}$/.test(fixed) ? fixed : localNow().date;
}

export async function getParish() {
  const e = await getEntry('parafia', 'parafia');
  if (!e) throw new Error('Brak src/content/ustawienia/parafia.yaml');
  return e.data;
}

export async function getScheduleData() {
  const e = await getEntry('msze', 'msze');
  if (!e) throw new Error('Brak src/content/ustawienia/msze.yaml');
  return e.data;
}

export async function getSchedule(): Promise<Schedule> {
  const d = await getScheduleData();
  return { masses: d.masses, confessions: d.confessions, office: d.office, exceptions: d.exceptions };
}

export async function getAnnouncements() {
  const all = await getCollection('ogloszenia', (e) => !e.data.draft);
  return all.sort((a, b) => compareISO(b.data.date, a.data.date));
}

export async function getEvents() {
  const all = await getCollection('wydarzenia');
  return all.sort((a, b) => compareISO(a.data.date, b.data.date) || (a.data.time ?? '').localeCompare(b.data.time ?? ''));
}

export async function getUpcomingEvents(from: ISODate, limit?: number) {
  const list = (await getEvents()).filter((e) => compareISO(e.data.endDate ?? e.data.date, from) >= 0);
  return limit ? list.slice(0, limit) : list;
}

export async function getIntentionWeeks() {
  const all = await getCollection('intencje');
  return all.sort((a, b) => compareISO(b.data.weekOf, a.data.weekOf));
}

export const CATEGORY_LABEL: Record<string, string> = {
  liturgia: 'Liturgia',
  wspolnota: 'Wspólnota',
  dzieci: 'Dzieci',
  charytatywne: 'Pomoc',
  pielgrzymka: 'Pielgrzymka',
  inne: 'Inne',
};
