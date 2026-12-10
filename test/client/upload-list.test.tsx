import { useState, type ChangeEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { pickFiles, useUploadList, type UploadItem } from '../../client/src/components/useUploadList.ts';

type Item = UploadItem & { file?: string; inboxId?: string; src?: string };

const file = (name: string, size = 100) => ({ name, size }) as File;
const pick = (files: File[]) =>
  ({ target: { files, value: 'C:\\fakepath\\x' } }) as unknown as ChangeEvent<HTMLInputElement>;

interface SetupOptions {
  initial?: Item[];
  max?: number;
  check?: (file: File) => string;
  prepare?: (file: File) => Partial<Item>;
  upload?: (file: File) => Promise<Partial<Item>>;
}

const setup = ({
  initial = [],
  max = 3,
  check = () => '',
  prepare,
  upload = async (f) => ({ inboxId: `in-${f.name}` }),
}: SetupOptions = {}) => {
  return renderHook(() => {
    const [items, setItems] = useState(initial);
    const list = useUploadList({ items, setItems, max, tooMany: 'Zu viele.', check, prepare, upload });
    return { items, ...list };
  });
};

describe('useUploadList', () => {
  it('shows picked files at once as loading and stores the upload result', async () => {
    let finish: (value: Partial<Item>) => void = () => {};
    const upload = vi.fn(() => new Promise<Partial<Item>>((resolve) => (finish = resolve)));
    const { result } = setup({ upload });

    act(() => result.current.handleFilesSelected(pick([file('a.pdf')])));
    expect(result.current.items).toEqual([{ key: expect.any(Number), name: 'a.pdf', size: 100, status: 'loading' }]);

    await act(async () => finish({ inboxId: 'in-1' }));
    expect(result.current.items[0]).toMatchObject({ name: 'a.pdf', inboxId: 'in-1', status: undefined });
  });

  it('marks files that fail the check, without uploading them', () => {
    const upload = vi.fn();
    const { result } = setup({ upload, check: (f) => (f.name.endsWith('.exe') ? 'Kein PDF.' : '') });

    act(() => result.current.handleFilesSelected(pick([file('virus.exe')])));
    expect(result.current.items[0]).toMatchObject({ status: 'error', error: 'Kein PDF.' });
    expect(upload).not.toHaveBeenCalled();
  });

  it('refuses files beyond the maximum – existing items count', () => {
    const { result } = setup({ max: 2, initial: [{ key: 0, file: 'alt.pdf' }] });

    act(() => result.current.handleFilesSelected(pick([file('1.pdf'), file('2.pdf')])));
    expect(result.current.items.map((i) => i.status ?? 'saved')).toEqual(['saved', 'loading', 'error']);
    expect(result.current.items[2].error).toBe('Zu viele.');
  });

  it('records a failed upload as an error on that item', async () => {
    const { result } = setup({ upload: () => Promise.reject(new Error('Server weg')) });

    act(() => result.current.handleFilesSelected(pick([file('a.pdf')])));
    await waitFor(() => expect(result.current.items[0]).toMatchObject({ status: 'error', error: 'Server weg' }));
  });

  it('keeps parallel uploads apart', async () => {
    const { result } = setup();

    act(() => result.current.handleFilesSelected(pick([file('a.pdf'), file('b.pdf')])));
    await waitFor(() => expect(result.current.items.every((i) => !i.status)).toBe(true));
    expect(result.current.items.map((i) => i.inboxId)).toEqual(['in-a.pdf', 'in-b.pdf']);
  });

  it('adds the fields of prepare while uploading (e.g. a preview)', () => {
    const { result } = setup({ prepare: (f) => ({ src: `blob:${f.name}` }), upload: () => new Promise(() => {}) });

    act(() => result.current.handleFilesSelected(pick([file('foto.jpg')])));
    expect(result.current.items[0]).toMatchObject({ src: 'blob:foto.jpg', status: 'loading' });
  });

  it('reports when the list is full and resets the file input', () => {
    const { result } = setup({ max: 1 });
    const event = pick([file('a.pdf')]);

    act(() => result.current.handleFilesSelected(event));
    expect(event.target.value).toBe('');
    expect(result.current.full).toBe(true);
  });

  it('removes an item', () => {
    const { result } = setup({
      initial: [
        { key: 1, file: 'a.pdf' },
        { key: 2, file: 'b.pdf' },
      ],
    });

    act(() => result.current.remove(1));
    expect(result.current.items.map((i) => i.file)).toEqual(['b.pdf']);
  });
});

describe('pickFiles', () => {
  it('checks every file and accepts only as many as fit', () => {
    const check = (f: File) => (f.name.endsWith('.exe') ? 'Kein Bild.' : '');
    const result = pickFiles([file('a.jpg'), file('b.exe'), file('c.jpg'), file('d.jpg')], {
      room: 2,
      check,
      tooMany: 'Zu viele.',
    });
    expect(result.map((r) => [r.file.name, r.error])).toEqual([
      ['a.jpg', ''],
      ['b.exe', 'Kein Bild.'],
      ['c.jpg', ''],
      ['d.jpg', 'Zu viele.'],
    ]);
  });
});
