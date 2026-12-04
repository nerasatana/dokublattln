// Start page: switch the entries between tiles and a list; the choice is remembered.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import EntryList from '../../client/src/components/EntryList.jsx';
import { loadEntryPage } from '../../client/src/api.js';
import { setViewPreference } from '../../client/src/viewPreference.js';

vi.mock('../../client/src/api.js', async (importOriginal) => ({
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
  photoCount: 0,
  attachmentCount: 0,
};

beforeEach(() => {
  loadEntryPage.mockResolvedValue({ entries: [ENTRY], page: 1, pageSize: 12, pageCount: 1, total: 1, sort: 'newest' });
});
afterEach(() => {
  setViewPreference('entry', 'cards');
  localStorage.clear();
});

async function renderList() {
  render(
    <MemoryRouter>
      <EntryList />
    </MemoryRouter>,
  );
  await screen.findByText('Kaffeemaschine entkalken');
  return document.querySelector('.cards');
}

describe('entry view', () => {
  it('shows tiles by default and switches to the list', async () => {
    const list = await renderList();
    expect(list.classList.contains('list-view')).toBe(false);
    expect(screen.getByRole('button', { name: 'Kacheln' }).getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Liste' }));
    expect(list.classList.contains('list-view')).toBe(true);
    expect(localStorage.getItem('doku-entry-view')).toBe('list');
  });

  it('puts the review badge next to the category in the list, not on the picture', async () => {
    setViewPreference('entry', 'list');
    await renderList();
    const badge = screen.getByText('Zu kontrollieren');
    expect(badge.closest('.card-labels')).toBeTruthy();
    expect(badge.closest('.card-image')).toBeNull();
  });
});
