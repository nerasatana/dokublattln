// Tag chips in the entry form: choose existing tags, add new ones, remove, no duplicates, paste a list.

import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import EntryForm from '../../client/src/components/EntryForm.tsx';
import { loadTags } from '../../client/src/api.ts';
import type { EntryFormInitial, EntryFormResult } from '../../client/src/components/EntryForm.tsx';

vi.mock('../../client/src/api.ts', async (importOriginal) => ({
  ...(await importOriginal()),
  loadTags: vi.fn(),
  loadCategories: vi.fn(() => Promise.resolve([{ name: 'Sonstiges', icon: 'folder', tone: 'gray', count: 0 }])),
}));

const VALID = { title: 'Kühlschrank', category: 'Sonstiges', tags: '', description: 'Temperatur prüfen' };

let onSave: Mock<(values: EntryFormResult) => Promise<boolean>>;
beforeEach(() => {
  vi.mocked(loadTags).mockResolvedValue([
    { tag: 'Küche', count: 3, only: 0 },
    { tag: 'Reinigung', count: 1, only: 0 },
    { tag: 'Wartung', count: 12, only: 0 },
  ]);
  onSave = vi.fn(async () => true);
});

const renderForm = async (initial: EntryFormInitial = {}) => {
  const router = createMemoryRouter(
    [{ path: '/', element: <EntryForm initialValues={{ ...VALID, ...initial }} onSave={onSave} /> }],
    { initialEntries: ['/'] },
  );
  render(<RouterProvider router={router} />);
  await waitFor(() => expect(loadTags).toHaveBeenCalled());
  return screen.getByRole('combobox', { name: /Tags/ }) as HTMLInputElement;
};

const chips = () =>
  [...document.getElementById('tags')!.closest('.MuiAutocomplete-root')!.querySelectorAll('.MuiChip-label')].map(
    (c) => c.textContent,
  );

const type = (input: HTMLElement, text: string) => {
  fireEvent.change(input, { target: { value: text } });
};

const savedTags = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(onSave).toHaveBeenCalled());
  return onSave.mock.calls[0]![0].tags;
};

describe('tag chips', () => {
  it('shows the existing tags with their counts and lets you choose one', async () => {
    const input = await renderForm();
    fireEvent.mouseDown(input);
    const list = await screen.findByRole('listbox');
    expect(
      within(list)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Küche(3)', 'Reinigung(1)', 'Wartung(12)']);

    fireEvent.click(within(list).getByText('Wartung'));
    expect(chips()).toEqual(['Wartung']);
    expect(await savedTags()).toBe('Wartung');
  });

  it('filters ignoring case and accents and hides tags already chosen', async () => {
    const input = await renderForm({ tags: 'Wartung' });
    type(input, 'kuch');
    const options = within(await screen.findByRole('listbox')).getAllByRole('option');
    expect(options.map((o) => o.textContent)).toEqual(['Küche(3)', 'Add “kuch” as a new tag']);

    type(input, 'wart');
    expect(
      within(screen.getByRole('listbox'))
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Add “wart” as a new tag']);
  });

  it('adds new tags with Enter or a comma', async () => {
    const input = await renderForm();
    type(input, 'Lager');
    fireEvent.keyDown(input, { key: 'Enter' });
    type(input, 'Bestellung');
    fireEvent.keyDown(input, { key: ',' });
    expect(chips()).toEqual(['Lager', 'Bestellung']);
    expect(input.value).toBe('');
  });

  it('offers the typed text as a new tag', async () => {
    const input = await renderForm();
    type(input, 'Labor');
    fireEvent.click(await screen.findByText('Add “Labor” as a new tag'));
    expect(chips()).toEqual(['Labor']);
  });

  it('ignores duplicates and keeps the spelling of an existing tag', async () => {
    const input = await renderForm({ tags: 'Lager' });
    type(input, 'KÜCHE');
    fireEvent.keyDown(input, { key: 'Enter' });
    type(input, 'lager');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(chips()).toEqual(['Lager', 'Küche']);
  });

  it('turns pasted comma-separated text into several chips', async () => {
    const input = await renderForm({ tags: 'Lager' });
    fireEvent.paste(input, { clipboardData: { getData: () => 'reinigung, Neu ,, Lager, Zweites' } });
    expect(chips()).toEqual(['Lager', 'Reinigung', 'Neu', 'Zweites']);
  });

  it('removes chips with × and Backspace and announces it', async () => {
    const input = await renderForm({ tags: 'Küche, Wartung, Lager' });
    fireEvent.click(document.querySelector('.MuiChip-deleteIcon')!);
    expect(chips()).toEqual(['Wartung', 'Lager']);
    expect(screen.getByText('Tag “Küche” removed.')).toBeTruthy();

    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(chips()).toEqual(['Wartung']);
    expect(await savedTags()).toBe('Wartung');
  });

  it('keeps typed text that was not confirmed when leaving the field', async () => {
    const input = await renderForm();
    type(input, 'Lager');
    fireEvent.blur(input);
    expect(chips()).toEqual(['Lager']);
  });

  it('still requires at least one tag and focuses the field', async () => {
    const input = await renderForm();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Please enter at least one tag.')).toBeTruthy();
    expect(document.activeElement).toBe(input);
    expect(onSave).not.toHaveBeenCalled();
  });
});
