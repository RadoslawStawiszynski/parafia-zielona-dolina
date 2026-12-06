import type { CollectionEntry } from 'astro:content';
import { buildIcs, type IcsEvent } from './ical';
import { absoluteUrl, buildToday } from './site';

export function toIcsEvent(e: CollectionEntry<'wydarzenia'>): IcsEvent {
  return {
    uid: `${e.id}@parafia-zielona-dolina.example.org`,
    title: e.data.title,
    date: e.data.date,
    endDate: e.data.endDate,
    time: e.data.time,
    endTime: e.data.endTime,
    location: e.data.place,
    description: e.data.summary,
    url: absoluteUrl(`/kalendarz/${e.id}/`),
  };
}

/** DTSTAMP z daty odniesienia: ten sam build daje identyczny plik. */
export function icsFor(entries: CollectionEntry<'wydarzenia'>[], name: string): string {
  return buildIcs(entries.map(toIcsEvent), {
    calendarName: name,
    now: new Date(`${buildToday()}T00:00:00Z`),
  });
}
