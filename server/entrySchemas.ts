// Runtime checks of entry requests with zod. Each check keeps its German message; the first
// problem in field order is reported, as the form shows one message at a time.

import { z } from 'zod';
import { config } from './config.ts';
import { UserError } from './errors.ts';
import { IMAGE_FILE_PATTERN, PDF_INBOX_PATTERN, PHOTO_FILE_PATTERN } from './inbox.ts';
import { tagsAsList } from './markdown.ts';
import { isCategory } from './categoryStore.ts';
import { MAX_LINKS, MAX_LINK_LABEL_LENGTH, MAX_URL_LENGTH, normalizeUrl } from '#shared/links.ts';
import { MAX_TAG_LENGTH } from '#shared/limits.ts';
import type { AttachmentRequest, Link, PhotoRequest } from '#shared/types.ts';

export const LIMITS = {
  title: 200,
  tag: MAX_TAG_LENGTH,
  tags: 30,
  description: 20_000,
  ocrText: 100_000,
  attachmentName: 150,
  reviewNote: 500,
};

// Stored PDF attachment: <entry-id>-<6 chars>.pdf
export const ATTACHMENT_PATTERN = /^\d{8}-\d{6}-[a-z0-9]{4}-[a-z0-9]{6}\.pdf$/;

/** Parses with the schema; the first problem becomes a UserError (400). */
export const parseOrThrow = <T extends z.ZodType>(schema: T, value: unknown): z.output<T> => {
  const result = schema.safeParse(value);
  if (!result.success) throw new UserError(result.error.issues[0]?.message ?? 'Ungültige Eingabe.');
  return result.data;
};

const fail = (ctx: z.RefinementCtx, message: string) => {
  ctx.addIssue({ code: 'custom', message });
  return z.NEVER;
};

/** Optional text: missing = '', Windows line ends and outer spaces removed. */
export const text = (name: string, max: number) =>
  z
    .string({ error: `Das Feld „${name}“ hat ein ungültiges Format.` })
    .nullish()
    .transform((value) => (value ?? '').replace(/\r\n/g, '\n').trim())
    .pipe(z.string().max(max, `Das Feld „${name}“ ist zu lang (maximal ${max} Zeichen).`));

const collapseSpaces = (value: string) => value.replace(/\s+/g, ' ');

// Missing = empty list; the length is checked before the items.
const list = <T extends z.ZodType>(item: T, max: number, formatError: string, tooMany: string) =>
  z
    .array(z.unknown(), { error: formatError })
    .nullish()
    .transform((value) => value ?? [])
    .pipe(z.array(z.unknown()).max(max, tooMany))
    .pipe(z.array(item));

const object = (formatError: string) =>
  z.custom<Record<string, unknown>>((value) => Boolean(value) && typeof value === 'object', formatError);

const cleanAttachmentName = (name: unknown): string => {
  const cleaned = String(name ?? '')
    .replace(/^.*[\\/]/, '')
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .trim()
    .slice(0, LIMITS.attachmentName);
  return cleaned || 'Dokument.pdf';
};

// { file, name } = keep, { inboxId, name } = newly uploaded
const attachment = object('Die Anhänge haben ein ungültiges Format.').transform((a, ctx): AttachmentRequest => {
  const name = cleanAttachmentName(a.name);
  if (a.file != null) {
    if (typeof a.file !== 'string' || !ATTACHMENT_PATTERN.test(a.file)) return fail(ctx, 'Ungültiger Anhang.');
    return { file: a.file, name };
  }
  if (typeof a.inboxId !== 'string' || !PDF_INBOX_PATTERN.test(a.inboxId)) {
    return fail(ctx, 'Ungültige PDF-Referenz.');
  }
  return { inboxId: a.inboxId, name };
});

// { file } = keep, { inboxId } = newly uploaded; order = display order
const photo = object('Die Fotos haben ein ungültiges Format.').transform((f, ctx): PhotoRequest => {
  if (f.file != null) {
    if (typeof f.file !== 'string' || !PHOTO_FILE_PATTERN.test(f.file)) return fail(ctx, 'Ungültiges Foto.');
    return { file: f.file };
  }
  if (typeof f.inboxId !== 'string' || !IMAGE_FILE_PATTERN.test(f.inboxId)) {
    return fail(ctx, 'Ungültige Bild-Referenz.');
  }
  return { inboxId: f.inboxId };
});

// "www.example.at" becomes "https://www.example.at"; only http(s) is allowed (no javascript:, file: …).
const link = z
  .object(
    {
      url: text('Adresse', MAX_URL_LENGTH)
        .transform((value) => value.replace(/\s+/g, ''))
        .pipe(z.string().min(1, 'Bitte eine Adresse (URL) eingeben.')),
      label: text('Bezeichnung', MAX_LINK_LABEL_LENGTH).transform(collapseSpaces),
    },
    { error: 'Die Links haben ein ungültiges Format.' },
  )
  .transform(({ url, label }, ctx): Link => {
    const normalized = normalizeUrl(url);
    if (!normalized) {
      return fail(ctx, `„${url.slice(0, 60)}“ ist keine gültige Webadresse (z. B. https://www.beispiel.at).`);
    }
    return { url: normalized, label };
  });

export const linksSchema = list(
  link,
  MAX_LINKS,
  'Die Links haben ein ungültiges Format.',
  `Höchstens ${MAX_LINKS} Links pro Eintrag.`,
);

const tagsSchema = z
  .union([z.string(), z.array(z.unknown())], { error: 'Die Tags haben ein ungültiges Format.' })
  .nullish()
  .transform(tagsAsList)
  .pipe(
    z
      .array(z.string())
      .min(1, 'Bitte mindestens einen Tag eingeben.')
      .max(LIMITS.tags, `Bitte höchstens ${LIMITS.tags} Tags angeben.`),
  )
  .superRefine((tags, ctx) => {
    const tooLong = tags.find((t) => t.length > LIMITS.tag);
    if (tooLong) fail(ctx, `Der Tag „${tooLong.slice(0, 20)}…“ ist zu lang (maximal ${LIMITS.tag} Zeichen).`);
  });

export const entrySchema = z.object({
  title: text('Titel', LIMITS.title).transform(collapseSpaces).pipe(z.string().min(1, 'Bitte einen Titel eingeben.')),
  category: z
    .string({
      error: (issue) => (issue.input ? 'Bitte eine gültige Kategorie wählen.' : 'Bitte eine Kategorie wählen.'),
    })
    .min(1, 'Bitte eine Kategorie wählen.')
    .refine(isCategory, 'Bitte eine gültige Kategorie wählen.'),
  tags: tagsSchema,
  description: text('Beschreibung', LIMITS.description).pipe(z.string().min(1, 'Bitte eine Beschreibung eingeben.')),
  ocrText: text('Text', LIMITS.ocrText),
  attachments: list(
    attachment,
    config.maxAttachments,
    'Die Anhänge haben ein ungültiges Format.',
    `Höchstens ${config.maxAttachments} PDF-Anhänge pro Eintrag.`,
  ),
  photos: list(
    photo,
    config.maxPhotos,
    'Die Fotos haben ein ungültiges Format.',
    `Höchstens ${config.maxPhotos} Fotos pro Eintrag.`,
  ),
  // Missing = keep the existing links (the edit form does not send them)
  links: linksSchema.optional(),
});

export type EntryInput = z.output<typeof entrySchema>;

export const taskSchema = z.object({
  index: z.number({ error: 'Ungültige Checkbox.' }).int('Ungültige Checkbox.').min(0, 'Ungültige Checkbox.'),
  checked: z.boolean({ error: '„checked“ muss true oder false sein.' }),
});
