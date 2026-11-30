import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import Edit from '../../client/src/pages/Edit.jsx';
import { loadEntry, updateEntry } from '../../client/src/api.js';
import { storedEntry } from '../helpers/factories.js';

vi.mock('../../client/src/api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  loadEntry: vi.fn(),
  updateEntry: vi.fn(),
}));

const CONFLICT = 'Der Eintrag wurde inzwischen an anderer Stelle geändert.';

function renderEdit() {
  const router = createMemoryRouter(
    [
      { path: '/entry/:id/edit', element: <Edit /> },
      { path: '/entry/:id', element: <p>Detailseite</p> },
    ],
    { initialEntries: ['/entry/20261128-090000-test/edit'] },
  );
  render(<RouterProvider router={router} />);
}

async function saveWithTitle(title) {
  fireEvent.change(await screen.findByLabelText(/^Titel/), { target: { value: title } });
  fireEvent.click(screen.getByRole('button', { name: 'Änderungen speichern' }));
}

beforeEach(() => {
  loadEntry.mockReset();
  updateEntry.mockReset();
  loadEntry.mockResolvedValue(storedEntry({ title: 'Alt', version: 'v1' }));
});

describe('Edit page with conflicting changes', () => {
  it('sends the loaded version along', async () => {
    updateEntry.mockResolvedValue({});
    renderEdit();
    await saveWithTitle('Neu');

    expect(await screen.findByText('Detailseite')).toBeTruthy();
    expect(updateEntry).toHaveBeenCalledWith('20261128-090000-test', expect.objectContaining({ version: 'v1' }));
  });

  it('explains a conflict, keeps the form and can load the current version', async () => {
    updateEntry.mockRejectedValue(Object.assign(new Error(CONFLICT), { status: 409 }));
    renderEdit();
    await saveWithTitle('Meine Änderung');

    expect((await screen.findByRole('alert')).textContent).toContain(CONFLICT);
    expect(screen.getByLabelText(/^Titel/).value).toBe('Meine Änderung');
    expect(screen.getByRole('link', { name: 'In neuem Tab ansehen' }).getAttribute('target')).toBe('_blank');

    loadEntry.mockResolvedValue(storedEntry({ title: 'Aus dem anderen Tab', version: 'v2' }));
    fireEvent.click(screen.getByRole('button', { name: 'Aktuelle Version laden' }));

    expect(await screen.findByDisplayValue('Aus dem anderen Tab')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();

    updateEntry.mockResolvedValue({});
    await saveWithTitle('Danach gespeichert');
    expect(updateEntry).toHaveBeenLastCalledWith('20261128-090000-test', expect.objectContaining({ version: 'v2' }));
  });

  it('shows other save errors without the conflict actions', async () => {
    updateEntry.mockRejectedValue(Object.assign(new Error('Bitte einen Titel eingeben.'), { status: 400 }));
    renderEdit();
    await saveWithTitle('X');

    expect(await screen.findByText('Bitte einen Titel eingeben.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Aktuelle Version laden' })).toBeNull();
  });
});
