import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import {
  isoDate,
  mszeSchema,
  timeStr,
} from './lib/schemas';

const yaml = (file: string) => glob({ pattern: file, base: './src/content/ustawienia' });

const parafia = defineCollection({
  loader: yaml('parafia.yaml'),
  schema: z.object({
    name: z.string(),
    shortName: z.string(),
    patron: z.string(),
    town: z.string(),
    street: z.string(),
    postalCode: z.string(),
    phone: z.string(),
    email: z.email(),
    web: z.string(),
    bank: z.object({
      holder: z.string(),
      bankName: z.string(),
      account: z.string(),
      title: z.string(),
    }),
    tagline: z.string(),
  }),
});

const msze = defineCollection({
  loader: yaml('msze.yaml'),
  schema: mszeSchema,
});

const historia = defineCollection({
  loader: yaml('historia.yaml'),
  schema: z.object({
    lead: z.string(),
    patronNote: z.string(),
    events: z.array(z.object({ year: z.string(), title: z.string(), text: z.string() })),
  }),
});

const galeria = defineCollection({
  loader: yaml('galeria.yaml'),
  schema: z.object({
    intro: z.string(),
    items: z.array(
      z.object({
        title: z.string(),
        description: z.string(),
        kind: z.enum(['rozeta', 'dolina', 'arkady', 'promienie']),
        palette: z.enum(['zloto', 'zielen', 'burgund', 'blekit']),
        seed: z.number().int(),
      }),
    ),
  }),
});

const ogloszenia = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/ogloszenia' }),
  schema: z.object({
    title: z.string(),
    date: isoDate,
    summary: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

const intencje = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/intencje' }),
  schema: z.object({
    weekOf: isoDate,
    note: z.string().optional(),
    days: z.array(
      z.object({
        date: isoDate,
        label: z.string().optional(),
        masses: z.array(z.object({ time: timeStr, intention: z.union([z.string(), z.array(z.string())]) })),
      }),
    ),
  }),
});

const wydarzenia = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/wydarzenia' }),
  schema: z.object({
    title: z.string(),
    date: isoDate,
    endDate: isoDate.optional(),
    time: timeStr.optional(),
    endTime: timeStr.optional(),
    place: z.string(),
    category: z.enum(['liturgia', 'wspolnota', 'dzieci', 'charytatywne', 'pielgrzymka', 'inne']),
    summary: z.string(),
    featured: z.boolean().default(false),
  }),
});

const sakramenty = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/sakramenty' }),
  schema: z.object({
    title: z.string(),
    order: z.number(),
    summary: z.string(),
    when: z.string(),
    checklist: z.array(z.object({ title: z.string(), items: z.array(z.string()) })),
  }),
});

const wspolnoty = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/wspolnoty' }),
  schema: z.object({
    title: z.string(),
    order: z.number(),
    group: z.enum(['liturgiczne', 'formacja', 'dzieci-mlodziez', 'dzialanie']),
    summary: z.string(),
    meetings: z.string(),
    leader: z.string().optional(),
  }),
});

const duszpasterze = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/duszpasterze' }),
  schema: z.object({
    name: z.string(),
    role: z.string(),
    order: z.number(),
    since: z.string(),
    email: z.email().optional(),
    art: z.number().int(),
  }),
});

const pielgrzymki = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pielgrzymki' }),
  schema: z.object({
    title: z.string(),
    date: isoDate,
    endDate: isoDate.optional(),
    destination: z.string(),
    summary: z.string(),
    price: z.string(),
    deposit: z.string(),
    seats: z.number().int(),
    deadline: isoDate,
    leader: z.string(),
    departure: z.string(),
    includes: z.array(z.string()),
    art: z.object({
      kind: z.enum(['rozeta', 'dolina', 'arkady', 'promienie']),
      palette: z.enum(['zloto', 'zielen', 'burgund', 'blekit']),
      seed: z.number().int(),
    }),
  }),
});

export const collections = {
  parafia,
  msze,
  historia,
  galeria,
  ogloszenia,
  intencje,
  wydarzenia,
  sakramenty,
  wspolnoty,
  duszpasterze,
  pielgrzymki,
};
