import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import InputAdornment from '@mui/material/InputAdornment';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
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
import { usePageTitle } from '../helpers.ts';
import { groupLabel, groupStyle } from '../tagGroupStyle.ts';
import ConfirmDialog from '../components/ConfirmDialog.tsx';
import IconAction from '../components/IconAction.tsx';
import Loading from '../components/Loading.tsx';
import Message from '../components/Message.tsx';
import ReplacementTagField from '../components/ReplacementTagField.tsx';
import SecondaryButton from '../components/SecondaryButton.tsx';
import TagDialog from '../components/TagDialog.tsx';
import TagGroupDialog from '../components/TagGroupDialog.tsx';
import ViewToggle from '../components/ViewToggle.tsx';
import { useViewPreference } from '../viewPreference.ts';

const lower = (s) => s.toLocaleLowerCase('de');
const quotedList = (t, tags) => {
  const quoted = tags.map((tag) => t('search.quoted', { text: tag }));
  return quoted.length > 1 ? quoted.slice(0, -1).join(', ') + t('trashConfirm.and') + quoted.at(-1) : quoted[0];
};
const MAX_LISTED_ENTRIES = 8;

export default function Tags() {
  const { t } = useTranslation();
  usePageTitle(t('nav.tags'));
  const view = useViewPreference('tag');
  const [groups, setGroups] = useState(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  // { tag: null | tag, group, key } while the tag dialog is open
  const [editing, setEditing] = useState(null);
  // { group: null | group, key } while the group dialog is open
  const [editingGroup, setEditingGroup] = useState(null);
  const [removingGroup, setRemovingGroup] = useState(null);
  const [deleteGroupTags, setDeleteGroupTags] = useState(false);
  // { tags, entries, orphans } once loaded, when the group's tags are to be deleted too
  const [groupImpact, setGroupImpact] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [replaceWith, setReplaceWith] = useState('');
  const [replaceError, setReplaceError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadTagGroups()
      .then(setGroups)
      .catch((err) => {
        setGroups([]);
        setError(err.message);
      });
  }, []);

  const allTags = useMemo(() => (groups ?? []).flatMap((g) => g.tags), [groups]);
  const searchText = lower(query.trim());
  const groupNames = (groups ?? []).filter((g) => !g.isOther).map((g) => g.name);
  // Empty groups only without a search, so tags can be moved into them
  const visibleGroups = (groups ?? [])
    .map((g) => ({ ...g, tags: g.tags.filter((item) => lower(item.tag).includes(searchText)) }))
    .filter((g) => g.tags.length || (!searchText && !g.isOther));

  function done(next, message) {
    setGroups(next);
    setError('');
    setSuccess(message);
  }

  // Runs a save from a dialog: returns the error text for the dialog or '' after closing it
  async function fromDialog(close, run, message) {
    try {
      done(await run(), message);
    } catch (err) {
      return err.message;
    }
    close(null);
    return '';
  }

  function saveTag({ name, group }) {
    const before = editing.tag;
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
  }

  function saveGroup(values) {
    const before = editingGroup.group;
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
  }

  function askRemoveGroup(group) {
    setRemovingGroup(group);
    setDeleteGroupTags(false);
    setGroupImpact(null);
    setReplaceWith('');
    setReplaceError('');
  }

  function chooseDeleteGroupTags(value) {
    setDeleteGroupTags(value);
    if (value && !groupImpact) {
      loadTagGroupImpact(removingGroup.name)
        .then(setGroupImpact)
        .catch((err) => setReplaceError(err.message));
    }
  }

  async function removeGroup() {
    const { name, tags } = removingGroup;
    const withTags = deleteGroupTags && tags.length > 0;
    const replacement = replaceWith.trim();
    if (withTags && !groupImpact) return; // still loading
    if (withTags && groupImpact.orphans > 0 && !replacement) {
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
      if (withTags) setReplaceError(err.message);
      else {
        setSuccess('');
        setError(err.message);
        setRemovingGroup(null);
      }
    } finally {
      setBusy(false);
    }
  }

  function askRemove(tag) {
    setRemoving(tag);
    setReplaceWith('');
    setReplaceError('');
  }

  async function remove() {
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
      if (only > 0) setReplaceError(err.message);
      else {
        setSuccess('');
        setError(err.message);
        setRemoving(null);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <Link to="/" className="back">
        <ArrowLeft aria-hidden="true" size={18} />
        {t('notFound.home')}
      </Link>

      <header className="detail-head">
        <Box className="detail-title-block">
          <Typography variant="h1">{t('nav.tags')}</Typography>
          <Typography className="detail-date">{t('tagsPage.intro')}</Typography>
        </Box>
        <Stack direction="row" className="tag-page-actions">
          <SecondaryButton
            startIcon={<Plus aria-hidden="true" size={16} />}
            onClick={() => setEditingGroup({ group: null, key: Date.now() })}
          >
            {t('tagsPage.newGroup')}
          </SecondaryButton>
          <Button
            variant="contained"
            startIcon={<Plus aria-hidden="true" size={16} />}
            onClick={() => setEditing({ tag: null, group: '', key: Date.now() })}
          >
            {t('tagDialog.new')}
          </Button>
        </Stack>
      </header>

      <Message kind="success">{success}</Message>
      <Message>{error}</Message>

      {groups === null && <Loading>{t('tagsPage.loading')}</Loading>}
      {groups?.length === 0 && !error && <Typography className="hint">{t('tagsPage.empty')}</Typography>}

      {groups?.length > 0 && (
        <Stack direction="row" className="tag-page-bar">
          {allTags.length > 0 && (
            <TextField
              type="search"
              size="small"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('tagFilter.searchPlaceholder')}
              autoComplete="off"
              className="tag-page-search"
              slotProps={{
                htmlInput: { 'aria-label': t('tagFilter.search') },
                input: {
                  startAdornment: (
                    <InputAdornment position="start" sx={{ color: 'var(--text-muted)' }}>
                      <Search aria-hidden="true" size={16} />
                    </InputAdornment>
                  ),
                },
              }}
            />
          )}
          <ViewToggle page="tag" />
        </Stack>
      )}
      {searchText && visibleGroups.length === 0 && (
        <Typography className="hint">{t('tagFilter.noMatch', { query: query.trim() })}</Typography>
      )}

      {visibleGroups.map((g) => {
        const { Icon, tone } = groupStyle(g.icon);
        return (
          <section key={g.name} className="tag-section" aria-label={groupLabel(g)}>
            <Stack direction="row" className="tag-section-bar">
              <Typography variant="h2" className="tag-section-head">
                <Box component="span" className={`tag-group-icon ${tone}`} aria-hidden="true">
                  <Icon size={18} />
                </Box>
                {groupLabel(g)}
                <Box component="span" className="tag-section-count">
                  {t('tags.count', { count: g.tags.length })}
                </Box>
              </Typography>
              {!g.isOther && (
                <Box component="span" className="tag-item-actions">
                  <IconAction
                    label={t('tagsPage.editGroupNamed', { name: g.name })}
                    title={t('tagsPage.editGroup')}
                    onClick={() => setEditingGroup({ group: groups.find((x) => x.name === g.name), key: Date.now() })}
                  >
                    <Pencil aria-hidden="true" size={18} />
                  </IconAction>
                  <IconAction
                    tone="danger"
                    label={t('tagsPage.deleteGroupNamed', { name: g.name })}
                    title={t('tagsPage.deleteGroup')}
                    onClick={() => askRemoveGroup(groups.find((x) => x.name === g.name))}
                  >
                    <Trash2 aria-hidden="true" size={18} />
                  </IconAction>
                </Box>
              )}
            </Stack>
            <Box className="tag-section-body">
              {g.tags.length === 0 && (
                <Typography className="hint tag-section-empty">{t('tagsPage.groupEmpty')}</Typography>
              )}
              <List className={view === 'list' ? 'tag-list list-view' : 'tag-list'}>
                {g.tags.map((item) => (
                  <ListItem key={item.tag} className="tag-item">
                    <Box className="category-item-text">
                      <Box component="span" className="category-item-name">
                        {item.tag}
                      </Box>
                      {item.count > 0 ? (
                        <Link to={`/?tag=${encodeURIComponent(item.tag)}`} className="category-item-count">
                          {t('tags.entryCount', { count: item.count })}
                        </Link>
                      ) : (
                        <Box component="span" className="category-item-count">
                          {t('categories.noEntries')}
                        </Box>
                      )}
                    </Box>
                    <Box component="span" className="tag-item-actions">
                      <IconAction
                        label={t('common.editNamed', { name: item.tag })}
                        title={t('common.edit')}
                        onClick={() => setEditing({ tag: item, group: g.isOther ? '' : g.name, key: Date.now() })}
                      >
                        <Pencil aria-hidden="true" size={18} />
                      </IconAction>
                      <IconAction
                        tone="danger"
                        label={t('common.deleteNamed', { name: item.tag })}
                        title={t('common.delete')}
                        onClick={() => askRemove(item)}
                      >
                        <Trash2 aria-hidden="true" size={18} />
                      </IconAction>
                    </Box>
                  </ListItem>
                ))}
              </List>
            </Box>
          </section>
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
            <RadioGroup
              aria-label={t('tagsPage.groupTags')}
              value={deleteGroupTags ? 'delete' : 'keep'}
              onChange={(event) => chooseDeleteGroupTags(event.target.value === 'delete')}
              className="group-delete-choice"
            >
              <FormControlLabel
                value="keep"
                control={<Radio />}
                label={t('tagsPage.keepTags', { other: t('tags.otherGroup') })}
              />
              <FormControlLabel value="delete" control={<Radio />} label={t('tagsPage.deleteTags')} />
            </RadioGroup>
            {deleteGroupTags && !groupImpact && !replaceError && <Loading>{t('tagsPage.counting')}</Loading>}
            {deleteGroupTags && groupImpact && (
              <Alert
                severity={groupImpact.entries === 0 ? 'info' : 'warning'}
                role="status"
                className="group-delete-impact"
              >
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
                        <List className="orphan-list" aria-label={t('tagsPage.orphanList')}>
                          {groupImpact.orphanEntries.slice(0, MAX_LISTED_ENTRIES).map((e) => (
                            <ListItem key={e.id}>
                              <Box component="span" className="orphan-title">
                                {e.title}
                              </Box>
                              <Box component="span" className="orphan-tags">
                                {t('tagsPage.onlyTags', { count: e.tags.length, tags: quotedList(t, e.tags) })}
                              </Box>
                            </ListItem>
                          ))}
                          {groupImpact.orphans > MAX_LISTED_ENTRIES && (
                            <ListItem className="orphan-more">
                              {t('tagsPage.andMore', { count: groupImpact.orphans - MAX_LISTED_ENTRIES })}
                            </ListItem>
                          )}
                        </List>
                      </>
                    )}
                  </>
                )}
              </Alert>
            )}
            {deleteGroupTags && groupImpact?.orphans > 0 && (
              <Typography>{t('tagsPage.whichTag', { count: groupImpact.orphans })}</Typography>
            )}
            {deleteGroupTags && groupImpact?.orphans > 0 && (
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
          {removing?.count === 0 ? t('tagsPage.tagUnused') : t('tagsPage.tagRemovedFrom', { count: removing?.count })}
        </Typography>
        {removing?.only > 0 && (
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
}
