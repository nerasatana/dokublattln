// Tag management page: grouped list, search, rename/merge and delete with a replacement tag.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Tags from '../../client/src/pages/Tags.jsx';
import {
  createTag,
  createTagGroup,
  deleteTag,
  deleteTagGroup,
  loadTagGroupImpact,
  loadTagGroups,
  updateTag,
} from '../../client/src/api.js';
import { setViewPreference } from '../../client/src/viewPreference.js';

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
    isOther: true,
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
  createTagGroup: vi.fn(),
  deleteTagGroup: vi.fn(),
  loadTagGroupImpact: vi.fn(),
  updateTag: vi.fn(),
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
    await waitFor(() => expect(createTag).toHaveBeenCalledWith({ name: 'Hygieneplan' }));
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
    updateTag.mockResolvedValue(GROUPS);
    renderPage();
    const dialog = await openDialog('„Lager“ bearbeiten');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: ' Lagerraum ' } });
    expect(within(dialog).getByText('Alle 2 Einträge werden auf den neuen Namen umgestellt.')).toBeTruthy();
    fireEvent.click(within(dialog).getByText('Speichern'));
    await waitFor(() => expect(updateTag).toHaveBeenCalledWith('Lager', { name: 'Lagerraum' }));
    expect(await screen.findByText('„Lager“ heißt jetzt „Lagerraum“.')).toBeTruthy();
  });

  it('says when the new name merges two tags', async () => {
    updateTag.mockResolvedValue(GROUPS);
    renderPage();
    const dialog = await openDialog('„Lager“ bearbeiten');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: 'küche' } });
    expect(within(dialog).getByText(/„Küche“ gibt es schon/)).toBeTruthy();
    fireEvent.click(within(dialog).getByText('Zusammenführen'));
    expect(await screen.findByText('„Lager“ wurde mit „küche“ zusammengeführt.')).toBeTruthy();
  });

  it('rejects a comma in the name without asking the server', async () => {
    renderPage();
    const dialog = await openDialog('„Lager“ bearbeiten');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: 'a, b' } });
    fireEvent.click(within(dialog).getByText('Speichern'));
    expect(await within(dialog).findByText('Ein Tag darf kein Komma enthalten.')).toBeTruthy();
    expect(updateTag).not.toHaveBeenCalled();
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

  it('moves a tag into another group', async () => {
    updateTag.mockResolvedValue(GROUPS);
    renderPage();
    const dialog = await openDialog('„Lager“ bearbeiten');
    fireEvent.mouseDown(within(dialog).getByRole('combobox', { name: /Gruppe/ }));
    fireEvent.click(await screen.findByRole('option', { name: 'Geräte & Wartung' }));
    fireEvent.click(within(dialog).getByText('Speichern'));
    await waitFor(() => expect(updateTag).toHaveBeenCalledWith('Lager', { name: 'Lager', group: 'Geräte & Wartung' }));
    expect(await screen.findByText('„Lager“ ist jetzt in der Gruppe „Geräte & Wartung“.')).toBeTruthy();
  });

  it('adds a group with the chosen icon; "Weitere Tags" cannot be edited', async () => {
    createTagGroup.mockResolvedValue(GROUPS);
    renderPage();
    await screen.findByText('Lager');
    expect(screen.queryByLabelText('Gruppe „Weitere Tags“ bearbeiten')).toBeNull();

    fireEvent.click(screen.getByText('Neue Gruppe'));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: ' Labor ' } });
    fireEvent.click(within(dialog).getByLabelText('Kolben'));
    fireEvent.click(within(dialog).getByText('Gruppe anlegen'));
    await waitFor(() => expect(createTagGroup).toHaveBeenCalledWith({ name: 'Labor', icon: 'flask' }));
    expect(await screen.findByText('Die Gruppe „Labor“ wurde angelegt.')).toBeTruthy();
  });

  it('deletes a group and keeps its tags by default', async () => {
    deleteTagGroup.mockResolvedValue(GROUPS);
    renderPage();
    const dialog = await openDialog('Gruppe „Geräte & Wartung“ löschen');
    expect(within(dialog).getByText(/Die Gruppe enthält 2 Tags/)).toBeTruthy();
    expect(within(dialog).getByLabelText(/Behalten/).checked).toBe(true);
    fireEvent.click(within(dialog).getByText('Gruppe löschen'));
    await waitFor(() => expect(deleteTagGroup).toHaveBeenCalledWith('Geräte & Wartung', {}));
    expect(loadTagGroupImpact).not.toHaveBeenCalled();
  });

  it('deletes a group together with its tags, with a replacement where needed', async () => {
    deleteTagGroup.mockResolvedValue(GROUPS);
    loadTagGroupImpact.mockResolvedValue({
      tags: 2,
      entries: 4,
      orphans: 1,
      orphanEntries: [{ id: '20261128-100000-e1nb', title: 'Spülmaschine', tags: ['Küche', 'Wartung'] }],
    });
    renderPage();
    const dialog = await openDialog('Gruppe „Geräte & Wartung“ löschen');
    fireEvent.click(within(dialog).getByLabelText(/Ebenfalls löschen/));
    const title = await within(dialog).findByText('Die Tags werden aus 4 Einträgen entfernt.');
    const impact = title.closest('[role="status"]');
    expect(impact.textContent).toMatch(/Dieser Eintrag hätte danach aber keinen Tag mehr/);
    expect(loadTagGroupImpact).toHaveBeenCalledWith('Geräte & Wartung');
    const orphans = within(dialog).getByRole('list', { name: /keinen Tag mehr/ });
    expect(orphans.textContent).toBe('Spülmaschinehat nur die Tags „Küche“ und „Wartung“');

    fireEvent.click(within(dialog).getByText('Gruppe und Tags löschen'));
    expect(await within(dialog).findByText('Bitte einen Ersatz-Tag wählen oder eingeben.')).toBeTruthy();
    expect(deleteTagGroup).not.toHaveBeenCalled();

    fireEvent.change(within(dialog).getByLabelText(/Ersatz-Tag/), { target: { value: 'Lager' } });
    fireEvent.click(within(dialog).getByText('Gruppe und Tags löschen'));
    await waitFor(() =>
      expect(deleteTagGroup).toHaveBeenCalledWith('Geräte & Wartung', { deleteTags: true, replaceWith: 'Lager' }),
    );
    expect(await screen.findByText('Die Gruppe „Geräte & Wartung“ wurde mit ihren 2 Tags gelöscht.')).toBeTruthy();
  });

  it('switches the tags of every group between tiles and a list', async () => {
    renderPage();
    await screen.findByText('Lager');
    fireEvent.click(screen.getByRole('button', { name: 'Liste' }));
    const lists = [...document.querySelectorAll('.tag-list')];
    expect(lists.length).toBe(2);
    expect(lists.every((l) => l.classList.contains('list-view'))).toBe(true);
    expect(localStorage.getItem('doku-tag-view')).toBe('list');
    setViewPreference('tag', 'cards');
  });
});
