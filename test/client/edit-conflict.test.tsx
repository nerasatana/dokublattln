import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import Edit from '../../client/src/pages/Edit.tsx';
import { loadEntry, updateEntry } from '../../client/src/api.ts';
import { storedEntry } from '../helpers/factories.ts';
import type { Entry } from '#shared/types.ts';

vi.mock('../../client/src/api.ts', async (importOriginal) => ({
  ...(await importOriginal()),
  loadEntry: vi.fn(),
  updateEntry: vi.fn(),
}));

const CONFLICT = 'Der Eintrag wurde inzwischen an anderer Stelle geändert.';

const renderEdit = () => {
  const router = createMemoryRouter(
    [
      { path: '/entry/:id/edit', element: <Edit /> },
      { path: '/entry/:id', element: <p>Detailseite</p> },
    ],
    { initialEntries: ['/entry/20261128-090000-test/edit'] },
  );
  render(<RouterProvider router={router} />);
};

const saveWithTitle = async (title: string) => {
  fireEvent.change(await screen.findByLabelText(/^Title/), { target: { value: title } });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
};

beforeEach(() => {
  vi.mocked(loadEntry).mockReset();
  vi.mocked(updateEntry).mockReset();
  vi.mocked(loadEntry).mockResolvedValue(storedEntry({ title: 'Alt', version: 'v1' }));
});

describe('Edit page with conflicting changes', () => {
  it('sends the loaded version along', async () => {
    vi.mocked(updateEntry).mockResolvedValue({} as Entry);
    renderEdit();
    await saveWithTitle('Neu');

    expect(await screen.findByText('Detailseite')).toBeTruthy();
    expect(updateEntry).toHaveBeenCalledWith('20261128-090000-test', expect.objectContaining({ version: 'v1' }));
  });

  it('explains a conflict, keeps the form and can load the current version', async () => {
    vi.mocked(updateEntry).mockRejectedValue(Object.assign(new Error(CONFLICT), { status: 409 }));
    renderEdit();
    await saveWithTitle('Meine Änderung');

    expect((await screen.findByRole('alert')).textContent).toContain(CONFLICT);
    expect((screen.getByLabelText(/^Title/) as HTMLInputElement).value).toBe('Meine Änderung');
    expect(screen.getByRole('link', { name: 'View in a new tab' }).getAttribute('target')).toBe('_blank');

    vi.mocked(loadEntry).mockResolvedValue(storedEntry({ title: 'Aus dem anderen Tab', version: 'v2' }));
    fireEvent.click(screen.getByRole('button', { name: 'Load current version' }));

    expect(await screen.findByDisplayValue('Aus dem anderen Tab')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();

    vi.mocked(updateEntry).mockResolvedValue({} as Entry);
    await saveWithTitle('Danach gespeichert');
    expect(updateEntry).toHaveBeenLastCalledWith('20261128-090000-test', expect.objectContaining({ version: 'v2' }));
  });

  it('shows other save errors without the conflict actions', async () => {
    vi.mocked(updateEntry).mockRejectedValue(Object.assign(new Error('Bitte einen Titel eingeben.'), { status: 400 }));
    renderEdit();
    await saveWithTitle('X');

    expect(await screen.findByText('Bitte einen Titel eingeben.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Load current version' })).toBeNull();
  });
});
