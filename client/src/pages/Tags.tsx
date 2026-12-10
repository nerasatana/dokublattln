import { useEffect, useMemo, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import AlertTitle from '@mui/material/AlertTitle';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import InputAdornment from '@mui/material/InputAdornment';
import ListItem from '@mui/material/ListItem';
import Radio from '@mui/material/Radio';
import Typography from '@mui/material/Typography';
import {
  createTag,
  createTagGroup,
  deleteTag,
  deleteTagGroup,
  loadTagGroupImpact,
  loadTagGroups,
  updateTag,
  updateTagGroup,
} from '../api.ts';
import { errorMessage, usePageTitle } from '../helpers.ts';
import { groupLabel, groupStyle } from '../tagGroupStyle.ts';
import ConfirmDialog from '../components/ConfirmDialog.tsx';
import IconAction from '../components/IconAction.tsx';
import Loading from '../components/Loading.tsx';
import Message from '../components/Message.tsx';
import ReplacementTagField from '../components/ReplacementTagField.tsx';
import TagDialog from '../components/TagDialog.tsx';
import TagGroupDialog from '../components/TagGroupDialog.tsx';
import ViewToggle from '../components/ViewToggle.tsx';
import { useViewPreference } from '../viewPreference.ts';
import StyledBackLink from '../components/shared/StyledBackLink.tsx';
import {
  StyledItemCount,
  StyledItemCountLink,
  StyledItemName,
  StyledItemText,
} from '../components/shared/StyledItemText.tsx';
import { StyledPageActions, StyledPageHead, StyledPageTitleBlock } from '../components/shared/StyledPageHead.tsx';
import StyledToneIcon from '../components/shared/StyledToneIcon.tsx';
import {
  StyledGroupDeleteChoice,
  StyledGroupDeleteImpact,
  StyledOrphanList,
  StyledTagActions,
  StyledTagBar,
  StyledTagItem,
  StyledTagList,
  StyledTagSearch,
  StyledTagSection,
  StyledTagSectionBar,
  StyledTagSectionBody,
  StyledTagSectionHead,
} from './StyledTags.tsx';
import type { RemovalImpact, TagGroup, TagInfo } from '#shared/types.ts';

const lower = (s: string) => s.toLocaleLowerCase('de');
const quotedList = (t: TFunction, tags: string[]) => {
  const quoted = tags.map((tag) => t('search.quoted', { text: tag }));
  return quoted.length > 1 ? quoted.slice(0, -1).join(', ') + t('trashConfirm.and') + quoted.at(-1) : quoted[0];
};
const MAX_LISTED_ENTRIES = 8;

const Tags = () => {
  const { t } = useTranslation();
  usePageTitle(t('nav.tags'));
  const view = useViewPreference('tag');
  const [groups, setGroups] = useState<TagGroup[] | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  // While the tag dialog is open; tag null = new
  const [editing, setEditing] = useState<{ tag: TagInfo | null; group: string; key: number } | null>(null);
  // While the group dialog is open; group null = new
  const [editingGroup, setEditingGroup] = useState<{ group: TagGroup | null; key: number } | null>(null);
  const [removingGroup, setRemovingGroup] = useState<TagGroup | null>(null);
  const [deleteGroupTags, setDeleteGroupTags] = useState(false);
  // Once loaded, when the group's tags are to be deleted too
  const [groupImpact, setGroupImpact] = useState<(RemovalImpact & { tags: number }) | null>(null);
  const [removing, setRemoving] = useState<TagInfo | null>(null);
  const [replaceWith, setReplaceWith] = useState('');
  const [replaceError, setReplaceError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadTagGroups()
      .then(setGroups)
      .catch((err) => {
        setGroups([]);
        setError(errorMessage(err));
      });
  }, []);

  const allTags = useMemo(() => (groups ?? []).flatMap((g) => g.tags), [groups]);
  const searchText = lower(query.trim());
  const groupNames = (groups ?? []).filter((g) => !g.isOther).map((g) => g.name);
  // Empty groups only without a search, so tags can be moved into them
  const visibleGroups = (groups ?? [])
    .map((g) => ({ ...g, tags: g.tags.filter((item) => lower(item.tag).includes(searchText)) }))
    .filter((g) => g.tags.length || (!searchText && !g.isOther));

  const done = (next: TagGroup[], message: string) => {
    setGroups(next);
    setError('');
    setSuccess(message);
  };

  // Runs a save from a dialog: returns the error text for the dialog or '' after closing it
  const fromDialog = async (close: (value: null) => void, run: () => Promise<TagGroup[]>, message: string) => {
    try {
      done(await run(), message);
    } catch (err) {
      return errorMessage(err);
    }
    close(null);
    return '';
  };

  const saveTag = ({ name, group }: { name: string; group?: string }) => {
    const before = editing?.tag;
    if (!before) return fromDialog(setEditing, () => createTag({ name, group }), t('tagsPage.created', { name }));
    const merged = allTags.some((item) => item !== before && lower(item.tag) === lower(name));
    const message =
      name !== before.tag
        ? merged
          ? t('tagsPage.merged', { from: before.tag, to: name })
          : t('categories.renamed', { from: before.tag, to: name })
        : group
          ? t('tagsPage.inGroup', { name, group })
          : t('tagsPage.noGroup', { name });
    return fromDialog(setEditing, () => updateTag(before.tag, { name, group }), message);
  };

  const saveGroup = (values: { name: string; icon: string }) => {
    const before = editingGroup?.group;
    if (!before) {
      return fromDialog(
        setEditingGroup,
        () => createTagGroup(values),
        t('tagsPage.groupCreated', { name: values.name }),
      );
    }
    const message =
      values.name !== before.name
        ? t('categories.renamed', { from: before.name, to: values.name })
        : t('categories.saved', { name: values.name });
    return fromDialog(setEditingGroup, () => updateTagGroup(before.name, values), message);
  };

  const askRemoveGroup = (group: TagGroup | null) => {
    setRemovingGroup(group);
    setDeleteGroupTags(false);
    setGroupImpact(null);
    setReplaceWith('');
    setReplaceError('');
  };

  const chooseDeleteGroupTags = (value: boolean) => {
    setDeleteGroupTags(value);
    if (value && !groupImpact && removingGroup) {
      loadTagGroupImpact(removingGroup.name)
        .then(setGroupImpact)
        .catch((err) => setReplaceError(errorMessage(err)));
    }
  };

  const removeGroup = async () => {
    if (!removingGroup) return;
    const { name, tags } = removingGroup;
    const withTags = deleteGroupTags && tags.length > 0;
    const replacement = replaceWith.trim();
    if (withTags && !groupImpact) return; // still loading
    if (withTags && groupImpact && groupImpact.orphans > 0 && !replacement) {
      setReplaceError(t('tagsPage.replacementMissing'));
      return;
    }
    setBusy(true);
    try {
      done(
        await deleteTagGroup(name, withTags ? { deleteTags: true, replaceWith: replacement || undefined } : {}),
        withTags
          ? t('tagsPage.groupDeletedWithTags', { name, count: tags.length })
          : t('tagsPage.groupDeleted', { name }),
      );
      setRemovingGroup(null);
    } catch (err) {
      if (withTags) setReplaceError(errorMessage(err));
      else {
        setSuccess('');
        setError(errorMessage(err));
        setRemovingGroup(null);
      }
    } finally {
      setBusy(false);
    }
  };

  const askRemove = (tag: TagInfo) => {
    setRemoving(tag);
    setReplaceWith('');
    setReplaceError('');
  };

  const remove = async () => {
    if (!removing) return;
    const { tag, count, only } = removing;
    const replacement = replaceWith.trim();
    if (only > 0 && !replacement) {
      setReplaceError(t('tagsPage.replacementMissing'));
      return;
    }
    setBusy(true);
    try {
      done(
        await deleteTag(tag, only > 0 ? replacement : undefined),
        count === 0 ? t('categories.deleted', { name: tag }) : t('tagsPage.removedFrom', { tag, count }),
      );
      setRemoving(null);
    } catch (err) {
      if (only > 0) setReplaceError(errorMessage(err));
      else {
        setSuccess('');
        setError(errorMessage(err));
        setRemoving(null);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <StyledBackLink to='/'>
        <ArrowLeft aria-hidden='true' size={18} />
        {t('notFound.home')}
      </StyledBackLink>

      <StyledPageHead>
        <StyledPageTitleBlock>
          <Typography variant='h1'>{t('nav.tags')}</Typography>
          <Typography variant='body2' color='text.secondary'>
            {t('tagsPage.intro')}
          </Typography>
        </StyledPageTitleBlock>
        <StyledPageActions>
          <Button
            variant='outlined'
            color='inherit'
            startIcon={<Plus aria-hidden='true' size={16} />}
            onClick={() => setEditingGroup({ group: null, key: Date.now() })}
          >
            {t('tagsPage.newGroup')}
          </Button>
          <Button
            variant='contained'
            startIcon={<Plus aria-hidden='true' size={16} />}
            onClick={() => setEditing({ tag: null, group: '', key: Date.now() })}
          >
            {t('tagDialog.new')}
          </Button>
        </StyledPageActions>
      </StyledPageHead>

      <Message kind='success'>{success}</Message>
      <Message>{error}</Message>

      {groups === null && <Loading>{t('tagsPage.loading')}</Loading>}
      {groups?.length === 0 && !error && <Typography color='text.secondary'>{t('tagsPage.empty')}</Typography>}

      {groups && groups.length > 0 && (
        <StyledTagBar>
          {allTags.length > 0 && (
            <StyledTagSearch
              type='search'
              size='small'
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('tagFilter.searchPlaceholder')}
              autoComplete='off'
              slotProps={{
                htmlInput: { 'aria-label': t('tagFilter.search') },
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <Search aria-hidden='true' size={16} />
                    </InputAdornment>
                  ),
                },
              }}
            />
          )}
          <ViewToggle page='tag' />
        </StyledTagBar>
      )}
      {searchText && visibleGroups.length === 0 && (
        <Typography color='text.secondary'>{t('tagFilter.noMatch', { query: query.trim() })}</Typography>
      )}

      {visibleGroups.map((g) => {
        const { Icon, tone } = groupStyle(g.icon);
        return (
          <StyledTagSection key={g.name} component='section' variant='outlined' aria-label={groupLabel(g)}>
            <StyledTagSectionBar>
              <StyledTagSectionHead variant='h2'>
                <StyledToneIcon className={tone} aria-hidden='true'>
                  <Icon size={18} />
                </StyledToneIcon>
                {groupLabel(g)}
                <Typography component='span' variant='body2' color='text.secondary'>
                  {t('tags.count', { count: g.tags.length })}
                </Typography>
              </StyledTagSectionHead>
              {!g.isOther && (
                <StyledTagActions>
                  <IconAction
                    label={t('tagsPage.editGroupNamed', { name: g.name })}
                    title={t('tagsPage.editGroup')}
                    onClick={() =>
                      setEditingGroup({ group: groups?.find((x) => x.name === g.name) ?? null, key: Date.now() })
                    }
                  >
                    <Pencil aria-hidden='true' size={18} />
                  </IconAction>
                  <IconAction
                    tone='danger'
                    label={t('tagsPage.deleteGroupNamed', { name: g.name })}
                    title={t('tagsPage.deleteGroup')}
                    onClick={() => askRemoveGroup(groups?.find((x) => x.name === g.name) ?? null)}
                  >
                    <Trash2 aria-hidden='true' size={18} />
                  </IconAction>
                </StyledTagActions>
              )}
            </StyledTagSectionBar>
            <StyledTagSectionBody>
              {g.tags.length === 0 && (
                <Typography variant='body2' color='text.secondary'>
                  {t('tagsPage.groupEmpty')}
                </Typography>
              )}
              <StyledTagList view={view}>
                {g.tags.map((item) => (
                  <StyledTagItem key={item.tag} view={view}>
                    <StyledItemText inline={view === 'list'}>
                      <StyledItemName>{item.tag}</StyledItemName>
                      {item.count > 0 ? (
                        <StyledItemCountLink to={`/?tag=${encodeURIComponent(item.tag)}`}>
                          {t('tags.entryCount', { count: item.count })}
                        </StyledItemCountLink>
                      ) : (
                        <StyledItemCount>{t('categories.noEntries')}</StyledItemCount>
                      )}
                    </StyledItemText>
                    <StyledTagActions>
                      <IconAction
                        label={t('common.editNamed', { name: item.tag })}
                        title={t('common.edit')}
                        onClick={() => setEditing({ tag: item, group: g.isOther ? '' : g.name, key: Date.now() })}
                      >
                        <Pencil aria-hidden='true' size={18} />
                      </IconAction>
                      <IconAction
                        tone='danger'
                        label={t('common.deleteNamed', { name: item.tag })}
                        title={t('common.delete')}
                        onClick={() => askRemove(item)}
                      >
                        <Trash2 aria-hidden='true' size={18} />
                      </IconAction>
                    </StyledTagActions>
                  </StyledTagItem>
                ))}
              </StyledTagList>
            </StyledTagSectionBody>
          </StyledTagSection>
        );
      })}

      {editing && (
        <TagDialog
          key={editing.key}
          open
          tag={editing.tag}
          allTags={allTags}
          groups={groupNames}
          group={editing.group}
          onSave={saveTag}
          onClose={() => setEditing(null)}
        />
      )}

      {editingGroup && (
        <TagGroupDialog
          key={editingGroup.key}
          open
          group={editingGroup.group}
          onSave={saveGroup}
          onClose={() => setEditingGroup(null)}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(removingGroup)}
        title={t('tagsPage.deleteGroupTitle', { name: removingGroup?.name ?? '' })}
        Icon={Trash2}
        confirmText={
          deleteGroupTags && removingGroup?.tags.length ? t('tagsPage.deleteGroupAndTags') : t('tagsPage.deleteGroup')
        }
        busy={busy}
        onConfirm={removeGroup}
        onCancel={() => setRemovingGroup(null)}
      >
        {removingGroup?.tags.length ? (
          <>
            <Typography>{t('tagsPage.groupContains', { count: removingGroup.tags.length })}</Typography>
            <StyledGroupDeleteChoice
              aria-label={t('tagsPage.groupTags')}
              value={deleteGroupTags ? 'delete' : 'keep'}
              onChange={(event) => chooseDeleteGroupTags(event.target.value === 'delete')}
            >
              <FormControlLabel
                value='keep'
                control={<Radio />}
                label={t('tagsPage.keepTags', { other: t('tags.otherGroup') })}
              />
              <FormControlLabel value='delete' control={<Radio />} label={t('tagsPage.deleteTags')} />
            </StyledGroupDeleteChoice>
            {deleteGroupTags && !groupImpact && !replaceError && <Loading>{t('tagsPage.counting')}</Loading>}
            {deleteGroupTags && groupImpact && (
              <StyledGroupDeleteImpact severity={groupImpact.entries === 0 ? 'info' : 'warning'} role='status'>
                {groupImpact.entries === 0 ? (
                  t('tagsPage.tagsUnused')
                ) : (
                  <>
                    <AlertTitle>{t('tagsPage.tagsRemovedFrom', { count: groupImpact.entries })}</AlertTitle>
                    {t('tagsPage.entriesStay', { count: groupImpact.entries })}
                    {groupImpact.orphans > 0 && (
                      <>
                        {' '}
                        {t('tagsPage.orphans', { count: groupImpact.orphans })}
                        <StyledOrphanList aria-label={t('tagsPage.orphanList')}>
                          {groupImpact.orphanEntries.slice(0, MAX_LISTED_ENTRIES).map((e) => (
                            <ListItem key={e.id}>
                              <Typography component='span' variant='subtitle2'>
                                {e.title}
                              </Typography>
                              <Typography component='span' variant='body2' color='text.secondary'>
                                {t('tagsPage.onlyTags', { count: e.tags.length, tags: quotedList(t, e.tags) })}
                              </Typography>
                            </ListItem>
                          ))}
                          {groupImpact.orphans > MAX_LISTED_ENTRIES && (
                            <ListItem>
                              {t('tagsPage.andMore', { count: groupImpact.orphans - MAX_LISTED_ENTRIES })}
                            </ListItem>
                          )}
                        </StyledOrphanList>
                      </>
                    )}
                  </>
                )}
              </StyledGroupDeleteImpact>
            )}
            {deleteGroupTags && groupImpact && groupImpact.orphans > 0 && (
              <Typography>{t('tagsPage.whichTag', { count: groupImpact.orphans })}</Typography>
            )}
            {deleteGroupTags && groupImpact && groupImpact.orphans > 0 && (
              <ReplacementTagField
                options={allTags.filter((item) => !removingGroup.tags.includes(item)).map((item) => item.tag)}
                value={replaceWith}
                onChange={(text) => {
                  setReplaceWith(text);
                  setReplaceError('');
                }}
                error={replaceError}
              />
            )}
            {deleteGroupTags && !groupImpact?.orphans && replaceError && <Message>{replaceError}</Message>}
          </>
        ) : (
          <Typography>{t('tagsPage.groupNoTags')}</Typography>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        isOpen={Boolean(removing)}
        title={t('tagsPage.deleteTagTitle', { name: removing?.tag ?? '' })}
        Icon={Trash2}
        confirmText={t('tagsPage.deleteTag')}
        busy={busy}
        onConfirm={remove}
        onCancel={() => setRemoving(null)}
      >
        <Typography>
          {removing?.count === 0
            ? t('tagsPage.tagUnused')
            : t('tagsPage.tagRemovedFrom', { count: removing?.count ?? 0 })}
        </Typography>
        {removing && removing.only > 0 && (
          <>
            <Typography>{t('tagsPage.onlyTag', { count: removing.only })}</Typography>
            <ReplacementTagField
              options={allTags.filter((item) => item !== removing).map((item) => item.tag)}
              value={replaceWith}
              onChange={(text) => {
                setReplaceWith(text);
                setReplaceError('');
              }}
              error={replaceError}
            />
          </>
        )}
      </ConfirmDialog>
    </section>
  );
};

export default Tags;
