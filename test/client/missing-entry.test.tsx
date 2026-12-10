// A missing entry (404) or an invalid ID (400) shows the 404 page, any other error a message.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Detail from '../../client/src/pages/Detail.tsx';
import Edit from '../../client/src/pages/Edit.tsx';
import { loadEntry } from '../../client/src/api.ts';

vi.mock('../../client/src/api.ts', async (importOriginal) => ({
  ...(await importOriginal()),
  loadEntry: vi.fn(),
  loadNeighbors: vi.fn(() => new Promise(() => {})),
}));

const failWith = (status: number, message = 'Error from the server') =>
  vi.mocked(loadEntry).mockImplementation(() => Promise.reject(Object.assign(new Error(message), { status })));

const renderPage = (path: string) => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path='/entry/:id' element={<Detail />} />
        <Route path='/entry/:id/edit' element={<Edit />} />
      </Routes>
    </MemoryRouter>,
  );
};

// Braces matter: a function returned from beforeEach would be run as cleanup after the test
beforeEach(() => {
  vi.mocked(loadEntry).mockReset();
});

describe.each([
  ['detail page', '/entry/20261128-999999-abcd'],
  ['edit page', '/entry/20261128-999999-abcd/edit'],
])('%s', (_, path) => {
  it.each([
    ['a missing entry (404)', 404],
    ['an invalid ID (400)', 400],
  ])('shows the 404 page for %s', async (__, status) => {
    failWith(status);
    renderPage(path);
    expect(await screen.findByRole('heading', { name: "This page doesn't exist" })).toBeTruthy();
  });

  it('shows other errors as a message', async () => {
    failWith(500, 'Der Server antwortet gerade nicht.');
    renderPage(path);
    expect(await screen.findByText('Der Server antwortet gerade nicht.')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: "This page doesn't exist" })).toBeNull();
  });
});
