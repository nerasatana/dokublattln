// Start page: switch the entries between tiles and a list; the choice is remembered.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import EntryList from '../../client/src/components/EntryList.tsx';
import { loadEntryPage } from '../../client/src/api.ts';
import { setViewPreference } from '../../client/src/viewPreference.ts';

vi.mock('../../client/src/api.ts', async (importOriginal) => ({
  ...(await importOriginal()),
  loadEntryPage: vi.fn(),
  loadCategories: vi.fn(() => Promise.resolve([])),
}));

const ENTRY = {
  id: '20261128-100000-e1nb',
  title: 'Kaffeemaschine entkalken',
  category: 'Gerät',
  tags: ['Küche'],
  needsReview: true,
  photo: null,
  photoCount: 0,
  attachmentCount: 0,
  created: '2026-11-28T10:00:00.000Z',
};

beforeEach(() => {
  vi.mocked(loadEntryPage).mockResolvedValue({
    entries: [ENTRY],
    page: 1,
    pageSize: 12,
    pageCount: 1,
    total: 1,
    sort: 'newest',
  });
});
afterEach(() => {
  setViewPreference('entry', 'cards');
  localStorage.clear();
});

const renderList = async () => {
  render(
    <MemoryRouter>
      <EntryList />
    </MemoryRouter>,
  );
  await screen.findByText('Kaffeemaschine entkalken');
  return screen.getByText('Kaffeemaschine entkalken').closest('ul')!;
};

const columns = (list: Element) => getComputedStyle(list).gridTemplateColumns;

describe('entry view', () => {
  it('shows tiles by default and switches to the list', async () => {
    const list = await renderList();
    expect(columns(list)).toContain('auto-fill');
    expect(screen.getByRole('button', { name: 'Tiles' }).getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'List' }));
    expect(columns(list)).toBe('minmax(0px, 1fr)');
    expect(localStorage.getItem('doku-entry-view')).toBe('list');
  });

  it('puts the review badge next to the category in the list, not on the picture', async () => {
    setViewPreference('entry', 'list');
    await renderList();
    const badge = screen.getByText('To review').closest('.MuiChip-root')!;
    expect(badge.parentElement!.textContent).toContain('Gerät');
    expect(badge.closest('a')!.firstElementChild!.contains(badge)).toBe(false);
  });
});
