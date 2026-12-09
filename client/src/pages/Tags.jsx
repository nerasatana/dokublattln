import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  createTag,
  createTagGroup,
  deleteTag,
  deleteTagGroup,
  loadTagGroupImpact,
  loadTagGroups,
  updateTag,
  updateTagGroup,
} from '../api.js';
import { usePageTitle } from '../helpers.js';
import { groupStyle } from '../tagGroupStyle.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import IconAction from '../components/IconAction.jsx';
import Loading from '../components/Loading.jsx';
import Message from '../components/Message.jsx';
import ReplacementTagField from '../components/ReplacementTagField.jsx';
import SecondaryButton from '../components/SecondaryButton.jsx';
import TagDialog from '../components/TagDialog.jsx';
import TagGroupDialog from '../components/TagGroupDialog.jsx';
import ViewToggle from '../components/ViewToggle.jsx';
import { useViewPreference } from '../viewPreference.js';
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

const entriesText = (count) => (count === 1 ? '1 Eintrag' : `${count} Einträge`);
const lower = (s) => s.toLocaleLowerCase('de');
const tagsText = (count) => (count === 1 ? '1 Tag' : `${count} Tags`);
const quotedList = (tags) => {
  const quoted = tags.map((t) => `„${t}“`);
  return quoted.length > 1 ? `${quoted.slice(0, -1).join(', ')} und ${quoted.at(-1)}` : quoted[0];
};
const MAX_LISTED_ENTRIES = 8;

export default function Tags() {
  usePageTitle('Tags');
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
    .map((g) => ({ ...g, tags: g.tags.filter((t) => lower(t.tag).includes(searchText)) }))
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
    if (!before) return fromDialog(setEditing, () => createTag({ name, group }), `Der Tag „${name}“ wurde angelegt.`);
    const merged = allTags.some((t) => t !== before && lower(t.tag) === lower(name));
    const message =
      name !== before.tag
        ? merged
          ? `„${before.tag}“ wurde mit „${name}“ zusammengeführt.`
          : `„${before.tag}“ heißt jetzt „${name}“.`
        : group
          ? `„${name}“ ist jetzt in der Gruppe „${group}“.`
          : `„${name}“ ist jetzt ohne Gruppe.`;
    return fromDialog(setEditing, () => updateTag(before.tag, { name, group }), message);
  }

  function saveGroup(values) {
    const before = editingGroup.group;
    if (!before) {
      return fromDialog(setEditingGroup, () => createTagGroup(values), `Die Gruppe „${values.name}“ wurde angelegt.`);
    }
    const message =
      values.name !== before.name
        ? `„${before.name}“ heißt jetzt „${values.name}“.`
        : `„${values.name}“ wurde gespeichert.`;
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
      setReplaceError('Bitte einen Ersatz-Tag wählen oder eingeben.');
      return;
    }
    setBusy(true);
    try {
      done(
        await deleteTagGroup(name, withTags ? { deleteTags: true, replaceWith: replacement || undefined } : {}),
        withTags
          ? `Die Gruppe „${name}“ wurde mit ${tags.length === 1 ? 'ihrem Tag' : `ihren ${tags.length} Tags`} gelöscht.`
          : `Die Gruppe „${name}“ wurde gelöscht.`,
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
      setReplaceError('Bitte einen Ersatz-Tag wählen oder eingeben.');
      return;
    }
    setBusy(true);
    try {
      done(
        await deleteTag(tag, only > 0 ? replacement : undefined),
        count === 0
          ? `„${tag}“ wurde gelöscht.`
          : `„${tag}“ wurde aus ${count === 1 ? 'einem Eintrag' : `${count} Einträgen`} entfernt.`,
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
        Zur Startseite
      </Link>

      <header className="detail-head">
        <Box className="detail-title-block">
          <Typography variant="h1">Tags</Typography>
          <Typography className="detail-date">
            Ein Eintrag kann mehrere Tags haben. Umbenennen ändert alle betroffenen Einträge mit; bekommt ein Tag den
            Namen eines anderen, werden beide zusammengeführt. Gruppen ordnen die Tags hier und im Tag-Filter der
            Startseite.
          </Typography>
        </Box>
        <Stack direction="row" className="tag-page-actions">
          <SecondaryButton
            startIcon={<Plus aria-hidden="true" size={16} />}
            onClick={() => setEditingGroup({ group: null, key: Date.now() })}
          >
            Neue Gruppe
          </SecondaryButton>
          <Button
            variant="contained"
            startIcon={<Plus aria-hidden="true" size={16} />}
            onClick={() => setEditing({ tag: null, group: '', key: Date.now() })}
          >
            Neuer Tag
          </Button>
        </Stack>
      </header>

      <Message kind="success">{success}</Message>
      <Message>{error}</Message>

      {groups === null && <Loading>Tags werden geladen …</Loading>}
      {groups?.length === 0 && !error && (
        <Typography className="hint">Noch keine Tags und Gruppen vorhanden.</Typography>
      )}

      {groups?.length > 0 && (
        <Stack direction="row" className="tag-page-bar">
          {allTags.length > 0 && (
            <TextField
              type="search"
              size="small"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tags durchsuchen …"
              autoComplete="off"
              className="tag-page-search"
              slotProps={{
                htmlInput: { 'aria-label': 'Tags durchsuchen' },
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
        <Typography className="hint">Kein Tag passt zu „{query.trim()}“.</Typography>
      )}

      {visibleGroups.map((g) => {
        const { Icon, tone } = groupStyle(g.icon);
        return (
          <section key={g.name} className="tag-section" aria-label={g.name}>
            <Stack direction="row" className="tag-section-bar">
              <Typography variant="h2" className="tag-section-head">
                <Box component="span" className={`tag-group-icon ${tone}`} aria-hidden="true">
                  <Icon size={18} />
                </Box>
                {g.name}
                <Box component="span" className="tag-section-count">
                  {tagsText(g.tags.length)}
                </Box>
              </Typography>
              {!g.isOther && (
                <Box component="span" className="tag-item-actions">
                  <IconAction
                    label={`Gruppe „${g.name}“ bearbeiten`}
                    title="Gruppe bearbeiten"
                    onClick={() => setEditingGroup({ group: groups.find((x) => x.name === g.name), key: Date.now() })}
                  >
                    <Pencil aria-hidden="true" size={18} />
                  </IconAction>
                  <IconAction
                    tone="danger"
                    label={`Gruppe „${g.name}“ löschen`}
                    title="Gruppe löschen"
                    onClick={() => askRemoveGroup(groups.find((x) => x.name === g.name))}
                  >
                    <Trash2 aria-hidden="true" size={18} />
                  </IconAction>
                </Box>
              )}
            </Stack>
            <Box className="tag-section-body">
              {g.tags.length === 0 && (
                <Typography className="hint tag-section-empty">
                  Noch keine Tags. Beim Bearbeiten eines Tags lässt sich seine Gruppe wählen.
                </Typography>
              )}
              <List className={view === 'list' ? 'tag-list list-view' : 'tag-list'}>
                {g.tags.map((t) => (
                  <ListItem key={t.tag} className="tag-item">
                    <Box className="category-item-text">
                      <Box component="span" className="category-item-name">
                        {t.tag}
                      </Box>
                      {t.count > 0 ? (
                        <Link to={`/?tag=${encodeURIComponent(t.tag)}`} className="category-item-count">
                          {entriesText(t.count)}
                        </Link>
                      ) : (
                        <Box component="span" className="category-item-count">
                          Keine Einträge
                        </Box>
                      )}
                    </Box>
                    <Box component="span" className="tag-item-actions">
                      <IconAction
                        label={`„${t.tag}“ bearbeiten`}
                        title="Bearbeiten"
                        onClick={() => setEditing({ tag: t, group: g.isOther ? '' : g.name, key: Date.now() })}
                      >
                        <Pencil aria-hidden="true" size={18} />
                      </IconAction>
                      <IconAction
                        tone="danger"
                        label={`„${t.tag}“ löschen`}
                        title="Löschen"
                        onClick={() => askRemove(t)}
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
        title={`Gruppe „${removingGroup?.name ?? ''}“ löschen?`}
        Icon={Trash2}
        confirmText={deleteGroupTags && removingGroup?.tags.length ? 'Gruppe und Tags löschen' : 'Gruppe löschen'}
        busy={busy}
        onConfirm={removeGroup}
        onCancel={() => setRemovingGroup(null)}
      >
        {removingGroup?.tags.length ? (
          <>
            <Typography>
              Die Gruppe enthält {tagsText(removingGroup.tags.length)}. Was soll mit{' '}
              {removingGroup.tags.length === 1 ? 'ihm' : 'ihnen'} passieren?
            </Typography>
            <RadioGroup
              aria-label="Tags der Gruppe"
              value={deleteGroupTags ? 'delete' : 'keep'}
              onChange={(event) => chooseDeleteGroupTags(event.target.value === 'delete')}
              className="group-delete-choice"
            >
              <FormControlLabel
                value="keep"
                control={<Radio />}
                label="Behalten – sie stehen danach unter „Weitere Tags“"
              />
              <FormControlLabel value="delete" control={<Radio />} label="Ebenfalls löschen – aus allen Einträgen" />
            </RadioGroup>
            {deleteGroupTags && !groupImpact && !replaceError && (
              <Loading>Betroffene Einträge werden gezählt …</Loading>
            )}
            {deleteGroupTags && groupImpact && (
              <Alert
                severity={groupImpact.entries === 0 ? 'info' : 'warning'}
                role="status"
                className="group-delete-impact"
              >
                {groupImpact.entries === 0 ? (
                  'Kein Eintrag verwendet diese Tags.'
                ) : (
                  <>
                    <AlertTitle>
                      {groupImpact.entries === 1
                        ? 'Die Tags werden aus einem Eintrag entfernt.'
                        : `Die Tags werden aus ${groupImpact.entries} Einträgen entfernt.`}
                    </AlertTitle>
                    {groupImpact.entries === 1
                      ? 'Der Eintrag selbst bleibt erhalten.'
                      : 'Die Einträge selbst bleiben erhalten.'}
                    {groupImpact.orphans > 0 && (
                      <>
                        {groupImpact.orphans === 1
                          ? ' Dieser Eintrag hätte danach aber keinen Tag mehr:'
                          : ` Diese ${groupImpact.orphans} Einträge hätten danach aber keinen Tag mehr:`}
                        <List className="orphan-list" aria-label="Einträge, die danach keinen Tag mehr hätten">
                          {groupImpact.orphanEntries.slice(0, MAX_LISTED_ENTRIES).map((e) => (
                            <ListItem key={e.id}>
                              <Box component="span" className="orphan-title">
                                {e.title}
                              </Box>
                              <Box component="span" className="orphan-tags">
                                {e.tags.length === 1 ? 'hat nur den Tag' : 'hat nur die Tags'} {quotedList(e.tags)}
                              </Box>
                            </ListItem>
                          ))}
                          {groupImpact.orphans > MAX_LISTED_ENTRIES && (
                            <ListItem className="orphan-more">
                              … und {groupImpact.orphans - MAX_LISTED_ENTRIES} weitere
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
              <Typography>
                {groupImpact.orphans === 1
                  ? 'Welchen Tag soll er stattdessen bekommen?'
                  : 'Welchen Tag sollen sie stattdessen bekommen?'}
              </Typography>
            )}
            {deleteGroupTags && groupImpact?.orphans > 0 && (
              <ReplacementTagField
                options={allTags.filter((t) => !removingGroup.tags.includes(t)).map((t) => t.tag)}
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
          <Typography>Die Gruppe enthält keine Tags.</Typography>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        isOpen={Boolean(removing)}
        title={`Tag „${removing?.tag ?? ''}“ löschen?`}
        Icon={Trash2}
        confirmText="Tag löschen"
        busy={busy}
        onConfirm={remove}
        onCancel={() => setRemoving(null)}
      >
        <Typography>
          {removing?.count === 0
            ? 'Der Tag wird von keinem Eintrag verwendet.'
            : removing?.count === 1
              ? 'Der Tag wird aus einem Eintrag entfernt. Der Eintrag selbst bleibt erhalten.'
              : `Der Tag wird aus ${removing?.count} Einträgen entfernt. Die Einträge selbst bleiben erhalten.`}
        </Typography>
        {removing?.only > 0 && (
          <>
            <Typography>
              {removing.only === 1
                ? 'Ein Eintrag hat sonst keinen Tag. Welchen soll er stattdessen bekommen?'
                : `${removing.only} Einträge haben sonst keinen Tag. Welchen sollen sie stattdessen bekommen?`}
            </Typography>
            <ReplacementTagField
              options={allTags.filter((t) => t !== removing).map((t) => t.tag)}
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
