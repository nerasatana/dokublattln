// New entry with photos: picking checks the files, and leaving with picked photos asks first.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import NewEntry from '../../client/src/pages/NewEntry.tsx';

const image = (name: string, type = 'image/jpeg') => new File(['x'], name, { type });

const { createObjectURL, revokeObjectURL } = URL;
beforeAll(() => {
  URL.createObjectURL = () => 'blob:preview';
  URL.revokeObjectURL = () => {};
});
afterAll(() => {
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = revokeObjectURL;
});

const renderPage = () => {
  const router = createMemoryRouter(
    [
      { path: '/new/:mode', element: <NewEntry /> },
      { path: '/new', element: <h1>New entry – choice</h1> },
    ],
    { initialEntries: ['/new/photo'] },
  );
  render(<RouterProvider router={router} />);
  return router;
};

const pickPhotos = (files: File[]) => fireEvent.change(document.getElementById('photo')!, { target: { files } });

describe('new entry with photos', () => {
  it('takes valid photos and lists the rejected ones', () => {
    renderPage();
    pickPhotos([image('a.jpg'), image('notiz.txt', 'text/plain')]);
    expect(screen.getByText('1 photo selected')).toBeTruthy();
    expect(screen.getByText(/notiz\.txt: Not an image/)).toBeTruthy();
  });

  it('asks before leaving while photos are picked but not taken over yet', async () => {
    const router = renderPage();
    pickPhotos([image('a.jpg'), image('b.jpg')]);

    fireEvent.click(screen.getByText('Choose another option'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/The selected photos have not been taken over yet/)).toBeTruthy();

    fireEvent.click(within(dialog).getByText('Keep editing'));
    expect(router.state.location.pathname).toBe('/new/photo');

    fireEvent.click(screen.getByText('Choose another option'));
    fireEvent.click(within(await screen.findByRole('dialog')).getByText('Discard'));
    expect(await screen.findByText('New entry – choice')).toBeTruthy();
  });

  it('leaves without asking when nothing is picked', async () => {
    renderPage();
    fireEvent.click(screen.getByText('Choose another option'));
    expect(await screen.findByText('New entry – choice')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
