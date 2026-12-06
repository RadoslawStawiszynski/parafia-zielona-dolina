import type { APIRoute } from 'astro';
import { icsFor } from '../lib/events-ics';
import { getEvents, getParish } from '../lib/site';

export const GET: APIRoute = async () => {
  const parish = await getParish();
  const body = icsFor(await getEvents(), `${parish.name}: wydarzenia`);
  return new Response(body, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
};
