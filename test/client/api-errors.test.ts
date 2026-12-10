// Error answers of the server carry a code; the client turns it into text in the current language.

import { afterEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../client/src/i18n.ts';
import { createCategory, loadEntry, type ApiError } from '../../client/src/api.ts';
import type { ErrorResponse } from '#shared/errors.ts';

const answer = (status: number, body: ErrorResponse | { error: unknown }) =>
  vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

const failure = async (request: Promise<unknown>) => {
  try {
    await request;
  } catch (err) {
    return err as ApiError;
  }
  throw new Error('Expected the request to fail');
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('error answers', () => {
  it('shows the text of the code with its parameters, plus status and code', async () => {
    answer(409, { error: { code: 'category.exists', params: { name: 'Gerät' } } });
    const err = await failure(createCategory({ name: 'gerät' }));
    expect(err.message).toBe('The category “Gerät” already exists.');
    expect(err.status).toBe(409);
    expect(err.code).toBe('category.exists');
  });

  it('translates the name of the field', async () => {
    answer(400, { error: { code: 'field.tooLong', params: { field: 'title', max: 200 } } });
    expect((await failure(createCategory({ name: 'x' }))).message).toBe(
      'The field “Title” is too long (at most 200 characters).',
    );
  });

  it('follows the chosen language', async () => {
    await i18n.changeLanguage('de');
    answer(404, { error: { code: 'entry.notFound' } });
    expect((await failure(loadEntry('20261128-090000-k4fe'))).message).toBe('Diesen Eintrag gibt es nicht (mehr).');
  });

  it('shows a general text for a code it does not know', async () => {
    answer(400, { error: { code: 'something.new' } });
    expect((await failure(loadEntry('20261128-090000-k4fe'))).message).toBe('Unexpected error (status 400).');
  });

  it('shows a general text for an answer without a code', async () => {
    answer(500, { error: 'old text' });
    expect((await failure(loadEntry('20261128-090000-k4fe'))).message).toBe('Unexpected error (status 500).');
  });
});
