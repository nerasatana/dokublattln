// Tag management page: grouped list, search, rename/merge and delete with a replacement tag.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Tags from '../../client/src/pages/Tags.tsx';
import {
  createTag,
  createTagGroup,
  deleteTag,
  deleteTagGroup,
  loadTagGroupImpact,
  loadTagGroups,
  updateTag,
} from '../../client/src/api.ts';
import { setViewPreference } from '../../client/src/viewPreference.ts';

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

vi.mock('../../client/src/api.ts', async (importOriginal) => ({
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
  vi.mocked(loadTagGroups).mockResolvedValue(GROUPS);
});

const renderPage = () => {
  render(
    <MemoryRouter>
      <Tags />
    </MemoryRouter>,
  );
};

const openDialog = async (label: string | RegExp) => {
  fireEvent.click(await screen.findByLabelText(label));
  return screen.findByRole('dialog');
};

describe('tags page', () => {
  it('lists the tags by group with links to the filtered start page', async () => {
    renderPage();
    const group = await screen.findByRole('region', { name: 'Geräte & Wartung' });
    expect(within(group).getByText('Küche')).toBeTruthy();
    expect(within(group).getByRole('link', { name: '3 entries' }).getAttribute('href')).toBe('/?tag=K%C3%BCche');
    expect(screen.getByRole('region', { name: 'Other tags' })).toBeTruthy();
  });

  it('shows tags without entries without a link', async () => {
    renderPage();
    expect(await screen.findByText('Labor')).toBeTruthy();
    expect(screen.getByText('No entries').tagName).toBe('SPAN');
  });

  it('adds a new tag', async () => {
    vi.mocked(createTag).mockResolvedValue(GROUPS);
    renderPage();
    fireEvent.click(await screen.findByText('New tag'));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: ' Hygieneplan ' } });
    fireEvent.click(within(dialog).getByText('Create tag'));
    await waitFor(() => expect(createTag).toHaveBeenCalledWith({ name: 'Hygieneplan' }));
    expect(await screen.findByText('The tag “Hygieneplan” was created.')).toBeTruthy();
  });

  it('does not add a tag that already exists', async () => {
    renderPage();
    fireEvent.click(await screen.findByText('New tag'));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: 'lager' } });
    fireEvent.click(within(dialog).getByText('Create tag'));
    expect(await within(dialog).findByText('The tag “Lager” already exists.')).toBeTruthy();
    expect(createTag).not.toHaveBeenCalled();
  });

  it('filters by the search text and hides empty groups', async () => {
    renderPage();
    fireEvent.change(await screen.findByLabelText('Search tags'), { target: { value: 'lage' } });
    expect(screen.getByText('Lager')).toBeTruthy();
    expect(screen.queryByText('Küche')).toBeNull();
    expect(screen.queryByRole('region', { name: 'Geräte & Wartung' })).toBeNull();
  });

  it('renames a tag', async () => {
    vi.mocked(updateTag).mockResolvedValue(GROUPS);
    renderPage();
    const dialog = await openDialog('Edit “Lager”');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: ' Lagerraum ' } });
    expect(within(dialog).getByText('All 2 entries will be switched to the new name.')).toBeTruthy();
    fireEvent.click(within(dialog).getByText('Save'));
    await waitFor(() => expect(updateTag).toHaveBeenCalledWith('Lager', { name: 'Lagerraum' }));
    expect(await screen.findByText('“Lager” is now called “Lagerraum”.')).toBeTruthy();
  });

  it('says when the new name merges two tags', async () => {
    vi.mocked(updateTag).mockResolvedValue(GROUPS);
    renderPage();
    const dialog = await openDialog('Edit “Lager”');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: 'küche' } });
    expect(within(dialog).getByText(/“Küche” already exists/)).toBeTruthy();
    fireEvent.click(within(dialog).getByText('Merge'));
    expect(await screen.findByText('“Lager” was merged with “küche”.')).toBeTruthy();
  });

  it('rejects a comma in the name without asking the server', async () => {
    renderPage();
    const dialog = await openDialog('Edit “Lager”');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: 'a, b' } });
    fireEvent.click(within(dialog).getByText('Save'));
    expect(await within(dialog).findByText('A tag must not contain a comma.')).toBeTruthy();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('deletes a tag that every entry can lose', async () => {
    vi.mocked(deleteTag).mockResolvedValue(GROUPS);
    renderPage();
    const dialog = await openDialog('Delete “Küche”');
    expect(within(dialog).queryByLabelText(/Replacement tag/)).toBeNull();
    fireEvent.click(within(dialog).getByText('Delete tag'));
    await waitFor(() => expect(deleteTag).toHaveBeenCalledWith('Küche', undefined));
    expect(await screen.findByText('“Küche” was removed from 3 entries.')).toBeTruthy();
  });

  it('asks for a replacement when an entry would be left without a tag', async () => {
    vi.mocked(deleteTag).mockResolvedValue(GROUPS);
    renderPage();
    const dialog = await openDialog('Delete “Wartung”');
    expect(within(dialog).getByText(/One entry has no other tag/)).toBeTruthy();

    fireEvent.click(within(dialog).getByText('Delete tag'));
    expect(await within(dialog).findByText('Please choose or enter a replacement tag.')).toBeTruthy();
    expect(deleteTag).not.toHaveBeenCalled();

    fireEvent.change(within(dialog).getByLabelText(/Replacement tag/), { target: { value: 'Geräte' } });
    fireEvent.click(within(dialog).getByText('Delete tag'));
    await waitFor(() => expect(deleteTag).toHaveBeenCalledWith('Wartung', 'Geräte'));
  });

  it('moves a tag into another group', async () => {
    vi.mocked(updateTag).mockResolvedValue(GROUPS);
    renderPage();
    const dialog = await openDialog('Edit “Lager”');
    fireEvent.mouseDown(within(dialog).getByRole('combobox', { name: /Group/ }));
    fireEvent.click(await screen.findByRole('option', { name: 'Geräte & Wartung' }));
    fireEvent.click(within(dialog).getByText('Save'));
    await waitFor(() => expect(updateTag).toHaveBeenCalledWith('Lager', { name: 'Lager', group: 'Geräte & Wartung' }));
    expect(await screen.findByText('“Lager” is now in the group “Geräte & Wartung”.')).toBeTruthy();
  });

  it('adds a group with the chosen icon; "Other tags" cannot be edited', async () => {
    vi.mocked(createTagGroup).mockResolvedValue(GROUPS);
    renderPage();
    await screen.findByText('Lager');
    expect(screen.queryByLabelText('Edit group “Other tags”')).toBeNull();

    fireEvent.click(screen.getByText('New group'));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Name/), { target: { value: ' Labor ' } });
    fireEvent.click(within(dialog).getByLabelText('Flask'));
    fireEvent.click(within(dialog).getByText('Add group'));
    await waitFor(() => expect(createTagGroup).toHaveBeenCalledWith({ name: 'Labor', icon: 'flask' }));
    expect(await screen.findByText('The group “Labor” was created.')).toBeTruthy();
  });

  it('deletes a group and keeps its tags by default', async () => {
    vi.mocked(deleteTagGroup).mockResolvedValue(GROUPS);
    renderPage();
    const dialog = await openDialog('Delete group “Geräte & Wartung”');
    expect(within(dialog).getByText(/The group contains 2 tags/)).toBeTruthy();
    expect((within(dialog).getByLabelText(/Keep/) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(within(dialog).getByText('Delete group'));
    await waitFor(() => expect(deleteTagGroup).toHaveBeenCalledWith('Geräte & Wartung', {}));
    expect(loadTagGroupImpact).not.toHaveBeenCalled();
  });

  it('deletes a group together with its tags, with a replacement where needed', async () => {
    vi.mocked(deleteTagGroup).mockResolvedValue(GROUPS);
    vi.mocked(loadTagGroupImpact).mockResolvedValue({
      tags: 2,
      entries: 4,
      orphans: 1,
      orphanEntries: [{ id: '20261128-100000-e1nb', title: 'Spülmaschine', tags: ['Küche', 'Wartung'] }],
    });
    renderPage();
    const dialog = await openDialog('Delete group “Geräte & Wartung”');
    fireEvent.click(within(dialog).getByLabelText(/Delete them too/));
    const title = await within(dialog).findByText('The tags will be removed from 4 entries.');
    const impact = title.closest('[role="status"]')!;
    expect(impact.textContent).toMatch(/But this entry would then have no tag left/);
    expect(loadTagGroupImpact).toHaveBeenCalledWith('Geräte & Wartung');
    const orphans = within(dialog).getByRole('list', { name: /no tag left/ });
    expect(orphans.textContent).toBe('Spülmaschineonly has the tags “Küche” and “Wartung”');

    fireEvent.click(within(dialog).getByText('Delete group and tags'));
    expect(await within(dialog).findByText('Please choose or enter a replacement tag.')).toBeTruthy();
    expect(deleteTagGroup).not.toHaveBeenCalled();

    fireEvent.change(within(dialog).getByLabelText(/Replacement tag/), { target: { value: 'Lager' } });
    fireEvent.click(within(dialog).getByText('Delete group and tags'));
    await waitFor(() =>
      expect(deleteTagGroup).toHaveBeenCalledWith('Geräte & Wartung', { deleteTags: true, replaceWith: 'Lager' }),
    );
    expect(await screen.findByText('The group “Geräte & Wartung” was deleted with its 2 tags.')).toBeTruthy();
  });

  it('switches the tags of every group between tiles and a list', async () => {
    renderPage();
    await screen.findByText('Lager');
    fireEvent.click(screen.getByRole('button', { name: 'List' }));
    const lists = screen.getAllByRole('region').map((group) => group.querySelector('ul')!);
    expect(lists.length).toBe(2);
    expect(lists.every((l) => getComputedStyle(l).gridTemplateColumns === 'minmax(0px, 1fr)')).toBe(true);
    expect(localStorage.getItem('doku-tag-view')).toBe('list');
    setViewPreference('tag', 'cards');
  });
});
