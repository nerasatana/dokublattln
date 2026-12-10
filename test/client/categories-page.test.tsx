// Category management page: list, add and delete (with moving the entries).

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Categories from '../../client/src/pages/Categories.tsx';
import { createCategory, deleteCategory, loadCategories } from '../../client/src/api.ts';
import { setViewPreference } from '../../client/src/viewPreference.ts';

const LIST = [
  { name: 'Gerät', icon: 'wrench', tone: 'blue', isDefault: false, count: 3 },
  { name: 'Kontakt', icon: 'phone', tone: 'orange', isDefault: false, count: 0 },
  { name: 'Sonstiges', icon: 'folder', tone: 'gray', isDefault: true, count: 1 },
];

vi.mock('../../client/src/api.ts', async (importOriginal) => ({
  ...(await importOriginal()),
  loadCategories: vi.fn(),
  createCategory: vi.fn(),
  deleteCategory: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(loadCategories).mockResolvedValue(LIST);
});

const renderPage = () => {
  render(
    <MemoryRouter>
      <Categories />
    </MemoryRouter>,
  );
};

describe('categories page', () => {
  it('lists the categories with their counts; the default one cannot be deleted', async () => {
    renderPage();
    expect(await screen.findByText('3 entries')).toBeTruthy();
    expect(screen.getByText('No entries')).toBeTruthy();
    expect(screen.getByText('Default')).toBeTruthy();
    expect(screen.getByLabelText('Delete “Gerät”')).toBeTruthy();
    expect(screen.queryByLabelText('Delete “Sonstiges”')).toBeNull();
    expect(screen.getByLabelText('Edit “Sonstiges”')).toBeTruthy();
  });

  it('adds a category with the chosen icon and colour', async () => {
    vi.mocked(createCategory).mockResolvedValue([...LIST, { name: 'Labor', icon: 'syringe', tone: 'green', count: 0 }]);
    renderPage();
    fireEvent.click(await screen.findByText('New category'));
    const dialog = await screen.findByRole('dialog');

    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: ' Labor ' } });
    fireEvent.click(within(dialog).getByLabelText('Syringe'));
    fireEvent.click(within(dialog).getByLabelText('Green'));
    fireEvent.click(within(dialog).getByText('Add category'));

    await waitFor(() => expect(createCategory).toHaveBeenCalledWith({ name: 'Labor', icon: 'syringe', tone: 'green' }));
    expect(await screen.findByText('The category “Labor” was created.')).toBeTruthy();
  });

  it('shows the server message, e.g. for a duplicate name, and keeps the dialog open', async () => {
    vi.mocked(createCategory).mockRejectedValue(new Error('Die Kategorie „Gerät“ gibt es schon.'));
    renderPage();
    fireEvent.click(await screen.findByText('New category'));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: 'gerät' } });
    fireEvent.click(within(dialog).getByText('Add category'));

    expect(await within(dialog).findByText('Die Kategorie „Gerät“ gibt es schon.')).toBeTruthy();
  });

  it('asks where the entries go and moves them to the default category unless changed', async () => {
    vi.mocked(deleteCategory).mockResolvedValue(LIST.filter((c) => c.name !== 'Gerät'));
    renderPage();
    fireEvent.click(await screen.findByLabelText('Delete “Gerät”'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/3 entries belong to this category/)).toBeTruthy();

    fireEvent.click(within(dialog).getByText('Move and delete'));
    await waitFor(() => expect(deleteCategory).toHaveBeenCalledWith('Gerät', 'Sonstiges'));
    expect(await screen.findByText('“Gerät” was deleted, 3 entries are now in “Sonstiges”.')).toBeTruthy();
  });

  it('deletes an unused category without a target', async () => {
    vi.mocked(deleteCategory).mockResolvedValue(LIST.filter((c) => c.name !== 'Kontakt'));
    renderPage();
    fireEvent.click(await screen.findByLabelText('Delete “Kontakt”'));
    fireEvent.click(within(await screen.findByRole('dialog')).getByText('Delete category'));
    await waitFor(() => expect(deleteCategory).toHaveBeenCalledWith('Kontakt', undefined));
  });

  it('switches between tiles and a list', async () => {
    renderPage();
    await screen.findByText('3 entries');
    const list = screen.getByText('3 entries').closest('ul')!;
    expect(getComputedStyle(list).gridTemplateColumns).toContain('auto-fill');
    fireEvent.click(screen.getByRole('button', { name: 'List' }));
    expect(getComputedStyle(list).gridTemplateColumns).toBe('minmax(0px, 1fr)');
    expect(localStorage.getItem('doku-category-view')).toBe('list');
    setViewPreference('category', 'cards');
  });
});
