// New entry with photos: picking checks the files, and leaving with picked photos asks first.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import NewEntry from '../../client/src/pages/NewEntry.jsx';

const image = (name, type = 'image/jpeg') => new File(['x'], name, { type });

const { createObjectURL, revokeObjectURL } = URL;
beforeAll(() => {
  URL.createObjectURL = () => 'blob:preview';
  URL.revokeObjectURL = () => {};
});
afterAll(() => {
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = revokeObjectURL;
});

function renderPage() {
  const router = createMemoryRouter(
    [
      { path: '/new/:mode', element: <NewEntry /> },
      { path: '/new', element: <h1>Neuer Eintrag – Auswahl</h1> },
    ],
    { initialEntries: ['/new/photo'] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

const pickPhotos = (files) => fireEvent.change(document.getElementById('photo'), { target: { files } });

describe('new entry with photos', () => {
  it('takes valid photos and lists the rejected ones', () => {
    renderPage();
    pickPhotos([image('a.jpg'), image('notiz.txt', 'text/plain')]);
    expect(screen.getByText('1 Foto ausgewählt')).toBeTruthy();
    expect(screen.getByText(/notiz\.txt: Kein Bild/)).toBeTruthy();
  });

  it('asks before leaving while photos are picked but not taken over yet', async () => {
    const router = renderPage();
    pickPhotos([image('a.jpg'), image('b.jpg')]);

    fireEvent.click(screen.getByText('Andere Option wählen'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/Die ausgewählten Fotos sind noch nicht übernommen/)).toBeTruthy();

    fireEvent.click(within(dialog).getByText('Weiter bearbeiten'));
    expect(router.state.location.pathname).toBe('/new/photo');

    fireEvent.click(screen.getByText('Andere Option wählen'));
    fireEvent.click(within(await screen.findByRole('dialog')).getByText('Verwerfen'));
    expect(await screen.findByText('Neuer Eintrag – Auswahl')).toBeTruthy();
  });

  it('leaves without asking when nothing is picked', async () => {
    renderPage();
    fireEvent.click(screen.getByText('Andere Option wählen'));
    expect(await screen.findByText('Neuer Eintrag – Auswahl')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
