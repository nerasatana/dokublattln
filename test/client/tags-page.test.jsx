// Tag management page: grouped list, search, rename/merge and delete with a replacement tag.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Tags from '../../client/src/pages/Tags.jsx';
import { createTag, deleteTag, loadTagGroups, renameTag } from '../../client/src/api.js';

const GROUPS = [
  {
    name: 'Geräte & Wartung',
    icon: 'wrench',
    tags: [
      { tag: 'Küche', count: 3, only: 0 },
      { tag: 'Wartung', count: 1, only: 1 },
    ],
  },
  {
    name: 'Weitere Tags',
    icon: 'tag',
    tags: [
      { tag: 'Lager', count: 2, only: 0 },
      { tag: 'Labor', count: 0, only: 0 },
    ],
  },
];

vi.mock('../../client/src/api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  loadTagGroups: vi.fn(),
  createTag: vi.fn(),
  renameTag: vi.fn(),
  deleteTag: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  loadTagGroups.mockResolvedValue(GROUPS);
});

function renderPage() {
  render(
    <MemoryRouter>
      <Tags />
    </MemoryRouter>,
  );
}

async function openDialog(label) {
  fireEvent.click(await screen.findByLabelText(label));
  return screen.findByRole('dialog');
}

describe('tags page', () => {
  it('lists the tags by group with links to the filtered start page', async () => {
    renderPage();
    const group = await screen.findByRole('region', { name: 'Geräte & Wartung' });
    expect(within(group).getByText('Küche')).toBeTruthy();
    expect(within(group).getByRole('link', { name: '3 Einträge' }).getAttribute('href')).toBe('/?tag=K%C3%BCche');
    expect(screen.getByRole('region', { name: 'Weitere Tags' })).toBeTruthy();
  });

  it('shows tags without entries without a link', async () => {
    renderPage();
    expect(await screen.findByText('Labor')).toBeTruthy();
    expect(screen.getByText('Keine Einträge').tagName).toBe('SPAN');
  });

  it('adds a new tag', async () => {
    createTag.mockResolvedValue(GROUPS);
    renderPage();
    fireEvent.click(await screen.findByText('Neuer Tag'));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: ' Hygieneplan ' } });
    fireEvent.click(within(dialog).getByText('Tag anlegen'));
    await waitFor(() => expect(createTag).toHaveBeenCalledWith('Hygieneplan'));
    expect(await screen.findByText('Der Tag „Hygieneplan“ wurde angelegt.')).toBeTruthy();
  });

  it('does not add a tag that already exists', async () => {
    renderPage();
    fireEvent.click(await screen.findByText('Neuer Tag'));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: 'lager' } });
    fireEvent.click(within(dialog).getByText('Tag anlegen'));
    expect(await within(dialog).findByText('Den Tag „Lager“ gibt es schon.')).toBeTruthy();
    expect(createTag).not.toHaveBeenCalled();
  });

  it('filters by the search text and hides empty groups', async () => {
    renderPage();
    fireEvent.change(await screen.findByLabelText('Tags durchsuchen'), { target: { value: 'lage' } });
    expect(screen.getByText('Lager')).toBeTruthy();
    expect(screen.queryByText('Küche')).toBeNull();
    expect(screen.queryByRole('region', { name: 'Geräte & Wartung' })).toBeNull();
  });

  it('renames a tag', async () => {
    renameTag.mockResolvedValue(GROUPS);
    renderPage();
    const dialog = await openDialog('„Lager“ umbenennen');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: ' Lagerraum ' } });
    expect(within(dialog).getByText('Alle 2 Einträge werden auf den neuen Namen umgestellt.')).toBeTruthy();
    fireEvent.click(within(dialog).getByText('Umbenennen'));
    await waitFor(() => expect(renameTag).toHaveBeenCalledWith('Lager', 'Lagerraum'));
    expect(await screen.findByText('„Lager“ heißt jetzt „Lagerraum“.')).toBeTruthy();
  });

  it('says when the new name merges two tags', async () => {
    renameTag.mockResolvedValue(GROUPS);
    renderPage();
    const dialog = await openDialog('„Lager“ umbenennen');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: 'küche' } });
    expect(within(dialog).getByText(/„Küche“ gibt es schon/)).toBeTruthy();
    fireEvent.click(within(dialog).getByText('Zusammenführen'));
    expect(await screen.findByText('„Lager“ wurde mit „küche“ zusammengeführt.')).toBeTruthy();
  });

  it('rejects a comma in the name without asking the server', async () => {
    renderPage();
    const dialog = await openDialog('„Lager“ umbenennen');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: 'a, b' } });
    fireEvent.click(within(dialog).getByText('Umbenennen'));
    expect(await within(dialog).findByText('Ein Tag darf kein Komma enthalten.')).toBeTruthy();
    expect(renameTag).not.toHaveBeenCalled();
  });

  it('deletes a tag that every entry can lose', async () => {
    deleteTag.mockResolvedValue(GROUPS);
    renderPage();
    const dialog = await openDialog('„Küche“ löschen');
    expect(within(dialog).queryByLabelText(/Ersatz-Tag/)).toBeNull();
    fireEvent.click(within(dialog).getByText('Tag löschen'));
    await waitFor(() => expect(deleteTag).toHaveBeenCalledWith('Küche', undefined));
    expect(await screen.findByText('„Küche“ wurde aus 3 Einträgen entfernt.')).toBeTruthy();
  });

  it('asks for a replacement when an entry would be left without a tag', async () => {
    deleteTag.mockResolvedValue(GROUPS);
    renderPage();
    const dialog = await openDialog('„Wartung“ löschen');
    expect(within(dialog).getByText(/Ein Eintrag hat sonst keinen Tag/)).toBeTruthy();

    fireEvent.click(within(dialog).getByText('Tag löschen'));
    expect(await within(dialog).findByText('Bitte einen Ersatz-Tag wählen oder eingeben.')).toBeTruthy();
    expect(deleteTag).not.toHaveBeenCalled();

    fireEvent.change(within(dialog).getByLabelText(/Ersatz-Tag/), { target: { value: 'Geräte' } });
    fireEvent.click(within(dialog).getByText('Tag löschen'));
    await waitFor(() => expect(deleteTag).toHaveBeenCalledWith('Wartung', 'Geräte'));
  });
});
