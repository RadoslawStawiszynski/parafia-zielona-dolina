import type { APIRoute, GetStaticPaths } from 'astro';
import { icsFor } from '../../lib/events-ics';
import { getEvents } from '../../lib/site';

export const getStaticPaths: GetStaticPaths = async () => {
  const all = await getEvents();
  return all.map((entry) => ({ params: { slug: entry.id }, props: { entry } }));
};

export const GET: APIRoute = ({ props }) => {
  const entry = props.entry as Awaited<ReturnType<typeof getEvents>>[number];
  return new Response(icsFor([entry], entry.data.title), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  });
};
