import { z } from 'astro/zod';
import { WEEKDAYS, isISODate } from './date';

/** Data jako "RRRR-MM-DD"; YAML potrafi sparsować niecytowaną datę do obiektu Date. */
export const isoDate = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v),
  z.string().refine(isISODate, 'Data musi mieć postać RRRR-MM-DD i istnieć w kalendarzu'),
);

export const timeStr = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Godzina w formacie GG:MM (np. 07:30)');

export const massSchema = z.object({
  time: timeStr,
  note: z.string().optional(),
  vigil: z.boolean().optional(),
});

export const intervalSchema = z.object({
  from: timeStr,
  to: timeStr,
  place: z.string().optional(),
  note: z.string().optional(),
});

export const confessionsSchema = intervalSchema;

export const weekPlan = <T extends z.ZodType>(item: T) =>
  z.object(Object.fromEntries(WEEKDAYS.map((d) => [d, z.array(item).default([])])) as Record<(typeof WEEKDAYS)[number], z.ZodDefault<z.ZodArray<T>>>);

export const exceptionSchema = z
  .object({
    label: z.string(),
    date: isoDate.optional(),
    from: isoDate.optional(),
    to: isoDate.optional(),
    weekdays: z.array(z.enum(WEEKDAYS)).optional(),
    mode: z.enum(['replace', 'add', 'remove']),
    masses: z.array(massSchema).optional(),
    remove: z.array(timeStr).optional(),
    confessions: z.array(intervalSchema).optional(),
    noConfessions: z.boolean().optional(),
    office: z.array(intervalSchema).optional(),
    officeClosed: z.boolean().optional(),
    note: z.string().optional(),
  })
  .refine((e) => Boolean(e.date) !== Boolean(e.from), 'Podaj albo `date`, albo zakres `from` + `to`')
  .refine((e) => !e.from || Boolean(e.to), 'Zakres wymaga pola `to`');

export const mszeSchema = z.object({
  masses: weekPlan(massSchema),
  confessions: weekPlan(intervalSchema),
  office: weekPlan(intervalSchema),
  exceptions: z.array(exceptionSchema),
  notes: z.array(z.string()).default([]),
});
