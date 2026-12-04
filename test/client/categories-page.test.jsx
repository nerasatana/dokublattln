// Category management page: list, add and delete (with moving the entries).

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Categories from '../../client/src/pages/Categories.jsx';
import { createCategory, deleteCategory, loadCategories } from '../../client/src/api.js';
import { setViewPreference } from '../../client/src/viewPreference.js';

const LIST = [
  { name: 'Gerät', icon: 'wrench', tone: 'blue', isDefault: false, count: 3 },
  { name: 'Kontakt', icon: 'phone', tone: 'orange', isDefault: false, count: 0 },
  { name: 'Sonstiges', icon: 'folder', tone: 'gray', isDefault: true, count: 1 },
];

vi.mock('../../client/src/api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  loadCategories: vi.fn(),
  createCategory: vi.fn(),
  deleteCategory: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  loadCategories.mockResolvedValue(LIST);
});

function renderPage() {
  render(
    <MemoryRouter>
      <Categories />
    </MemoryRouter>,
  );
}

describe('categories page', () => {
  it('lists the categories with their counts; the default one cannot be deleted', async () => {
    renderPage();
    expect(await screen.findByText('3 Einträge')).toBeTruthy();
    expect(screen.getByText('Keine Einträge')).toBeTruthy();
    expect(screen.getByText('Standard')).toBeTruthy();
    expect(screen.getByLabelText('„Gerät“ löschen')).toBeTruthy();
    expect(screen.queryByLabelText('„Sonstiges“ löschen')).toBeNull();
    expect(screen.getByLabelText('„Sonstiges“ bearbeiten')).toBeTruthy();
  });

  it('adds a category with the chosen icon and colour', async () => {
    createCategory.mockResolvedValue([...LIST, { name: 'Labor', icon: 'syringe', tone: 'green', count: 0 }]);
    renderPage();
    fireEvent.click(await screen.findByText('Neue Kategorie'));
    const dialog = await screen.findByRole('dialog');

    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: ' Labor ' } });
    fireEvent.click(within(dialog).getByLabelText('Spritze'));
    fireEvent.click(within(dialog).getByLabelText('Grün'));
    fireEvent.click(within(dialog).getByText('Kategorie anlegen'));

    await waitFor(() => expect(createCategory).toHaveBeenCalledWith({ name: 'Labor', icon: 'syringe', tone: 'green' }));
    expect(await screen.findByText('Die Kategorie „Labor“ wurde angelegt.')).toBeTruthy();
  });

  it('shows the server message, e.g. for a duplicate name, and keeps the dialog open', async () => {
    createCategory.mockRejectedValue(new Error('Die Kategorie „Gerät“ gibt es schon.'));
    renderPage();
    fireEvent.click(await screen.findByText('Neue Kategorie'));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: 'gerät' } });
    fireEvent.click(within(dialog).getByText('Kategorie anlegen'));

    expect(await within(dialog).findByText('Die Kategorie „Gerät“ gibt es schon.')).toBeTruthy();
  });

  it('asks where the entries go and moves them to the default category unless changed', async () => {
    deleteCategory.mockResolvedValue(LIST.filter((c) => c.name !== 'Gerät'));
    renderPage();
    fireEvent.click(await screen.findByLabelText('„Gerät“ löschen'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/3 Einträge gehören zu dieser Kategorie/)).toBeTruthy();

    fireEvent.click(within(dialog).getByText('Verschieben und löschen'));
    await waitFor(() => expect(deleteCategory).toHaveBeenCalledWith('Gerät', 'Sonstiges'));
    expect(await screen.findByText('„Gerät“ wurde gelöscht, 3 Einträge sind jetzt in „Sonstiges“.')).toBeTruthy();
  });

  it('deletes an unused category without a target', async () => {
    deleteCategory.mockResolvedValue(LIST.filter((c) => c.name !== 'Kontakt'));
    renderPage();
    fireEvent.click(await screen.findByLabelText('„Kontakt“ löschen'));
    fireEvent.click(within(await screen.findByRole('dialog')).getByText('Kategorie löschen'));
    await waitFor(() => expect(deleteCategory).toHaveBeenCalledWith('Kontakt', undefined));
  });

  it('switches between tiles and a list', async () => {
    renderPage();
    await screen.findByText('3 Einträge');
    const list = document.querySelector('.category-list');
    expect(list.classList.contains('list-view')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Liste' }));
    expect(list.classList.contains('list-view')).toBe(true);
    expect(localStorage.getItem('doku-category-view')).toBe('list');
    setViewPreference('category', 'cards');
  });
});
