// Runtime checks of entry requests with zod. The first problem in field order is reported (as an
// error code), as the form shows one message at a time.

import { z } from 'zod';
import { config } from './config.ts';
import { UserError } from './errors.ts';
import { IMAGE_FILE_PATTERN, PDF_INBOX_PATTERN, PHOTO_FILE_PATTERN } from './inbox.ts';
import { tagsAsList } from './markdown.ts';
import { isCategory } from './categoryStore.ts';
import { MAX_LINKS, MAX_LINK_LABEL_LENGTH, MAX_URL_LENGTH, normalizeUrl } from '#shared/links.ts';
import { MAX_TAG_LENGTH } from '#shared/limits.ts';
import type { AttachmentRequest, Link, PhotoRequest } from '#shared/types.ts';
import type { ErrorCode, ErrorParams, FieldName } from '#shared/errors.ts';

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

// zod only carries a text per problem, so code and parameters travel in it as JSON
const err = (code: ErrorCode, params?: ErrorParams) => JSON.stringify({ code, params });

/** Parses with the schema; the first problem becomes a UserError (400). */
export const parseOrThrow = <T extends z.ZodType>(schema: T, value: unknown): z.output<T> => {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const message = result.error.issues[0]?.message;
  const { code, params } = message?.startsWith('{')
    ? (JSON.parse(message) as { code: ErrorCode; params?: ErrorParams })
    : { code: 'request.invalid' as const, params: undefined };
  throw new UserError(code, params);
};

const fail = (ctx: z.RefinementCtx, code: ErrorCode, params?: ErrorParams) => {
  ctx.addIssue({ code: 'custom', message: err(code, params) });
  return z.NEVER;
};

/** Optional text: missing = '', Windows line ends and outer spaces removed. */
export const text = (field: FieldName, max: number) =>
  z
    .string({ error: err('field.invalidFormat', { field }) })
    .nullish()
    .transform((value) => (value ?? '').replace(/\r\n/g, '\n').trim())
    .pipe(z.string().max(max, err('field.tooLong', { field, max })));

const collapseSpaces = (value: string) => value.replace(/\s+/g, ' ');

// Missing = empty list; the length is checked before the items.
const list = <T extends z.ZodType>(item: T, max: number, formatError: ErrorCode, tooMany: ErrorCode) =>
  z
    .array(z.unknown(), { error: err(formatError) })
    .nullish()
    .transform((value) => value ?? [])
    .pipe(z.array(z.unknown()).max(max, err(tooMany, { max })))
    .pipe(z.array(item));

const object = (formatError: ErrorCode) =>
  z.custom<Record<string, unknown>>((value) => Boolean(value) && typeof value === 'object', err(formatError));

const cleanAttachmentName = (name: unknown): string => {
  const cleaned = String(name ?? '')
    .replace(/^.*[\\/]/, '')
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .trim()
    .slice(0, LIMITS.attachmentName);
  return cleaned || 'Dokument.pdf';
};

// { file, name } = keep, { inboxId, name } = newly uploaded
const attachment = object('attachment.invalidFormat').transform((a, ctx): AttachmentRequest => {
  const name = cleanAttachmentName(a.name);
  if (a.file != null) {
    if (typeof a.file !== 'string' || !ATTACHMENT_PATTERN.test(a.file)) return fail(ctx, 'attachment.invalid');
    return { file: a.file, name };
  }
  if (typeof a.inboxId !== 'string' || !PDF_INBOX_PATTERN.test(a.inboxId)) {
    return fail(ctx, 'attachment.invalidReference');
  }
  return { inboxId: a.inboxId, name };
});

// { file } = keep, { inboxId } = newly uploaded; order = display order
const photo = object('photo.invalidFormat').transform((f, ctx): PhotoRequest => {
  if (f.file != null) {
    if (typeof f.file !== 'string' || !PHOTO_FILE_PATTERN.test(f.file)) return fail(ctx, 'photo.invalid');
    return { file: f.file };
  }
  if (typeof f.inboxId !== 'string' || !IMAGE_FILE_PATTERN.test(f.inboxId)) {
    return fail(ctx, 'photo.invalidReference');
  }
  return { inboxId: f.inboxId };
});

// "www.example.at" becomes "https://www.example.at"; only http(s) is allowed (no javascript:, file: …).
const link = z
  .object(
    {
      url: text('url', MAX_URL_LENGTH)
        .transform((value) => value.replace(/\s+/g, ''))
        .pipe(z.string().min(1, err('link.urlMissing'))),
      label: text('label', MAX_LINK_LABEL_LENGTH).transform(collapseSpaces),
    },
    { error: err('link.invalidFormat') },
  )
  .transform(({ url, label }, ctx): Link => {
    const normalized = normalizeUrl(url);
    if (!normalized) {
      return fail(ctx, 'link.urlInvalid', { url: url.slice(0, 60) });
    }
    return { url: normalized, label };
  });

export const linksSchema = list(link, MAX_LINKS, 'link.invalidFormat', 'link.tooMany');

const tagsSchema = z
  .union([z.string(), z.array(z.unknown())], { error: err('entry.tagsInvalidFormat') })
  .nullish()
  .transform(tagsAsList)
  .pipe(
    z
      .array(z.string())
      .min(1, err('entry.tagsMissing'))
      .max(LIMITS.tags, err('entry.tooManyTags', { max: LIMITS.tags })),
  )
  .superRefine((tags, ctx) => {
    const tooLong = tags.find((t) => t.length > LIMITS.tag);
    if (tooLong) fail(ctx, 'entry.tagTooLong', { tag: tooLong.slice(0, 20), max: LIMITS.tag });
  });

export const entrySchema = z.object({
  title: text('title', LIMITS.title)
    .transform(collapseSpaces)
    .pipe(z.string().min(1, err('entry.titleMissing'))),
  category: z
    .string({
      error: (issue) => err(issue.input ? 'entry.categoryInvalid' : 'entry.categoryMissing'),
    })
    .min(1, err('entry.categoryMissing'))
    .refine(isCategory, err('entry.categoryInvalid')),
  tags: tagsSchema,
  description: text('description', LIMITS.description).pipe(z.string().min(1, err('entry.descriptionMissing'))),
  ocrText: text('ocrText', LIMITS.ocrText),
  attachments: list(attachment, config.maxAttachments, 'attachment.invalidFormat', 'attachment.tooMany'),
  photos: list(photo, config.maxPhotos, 'photo.invalidFormat', 'photo.tooMany'),
  // Missing = keep the existing links (the edit form does not send them)
  links: linksSchema.optional(),
});

export type EntryInput = z.output<typeof entrySchema>;

export const taskSchema = z.object({
  index: z
    .number({ error: err('task.invalid') })
    .int(err('task.invalid'))
    .min(0, err('task.invalid')),
  checked: z.boolean({ error: err('task.checkedInvalid') }),
});
