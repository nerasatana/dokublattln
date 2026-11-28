import { useEffect, useId, useRef, useState } from 'react';
import { ExternalLink, Globe, Link2, Pencil, Plus, Trash2, X } from 'lucide-react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import { saveLinks } from '../api.js';
import ConfirmDialog from './ConfirmDialog.jsx';
import Highlighted from './Highlighted.jsx';
import { MAX_LINKS } from '../../../shared/links.js';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

/** "https://www.beispiel.at/service/" → "beispiel.at/service" – short form for display */
export function shortUrl(url) {
  try {
    const u = new URL(url);
    const rest = (u.pathname + u.search).replace(/\/$/, '');
    return u.host.replace(/^www\./, '') + (rest === '/' ? '' : rest);
  } catch {
    return url;
  }
}

/**
 * Web links of an entry on the detail page: open, add, edit, remove.
 * Saved immediately (PUT /entries/:id/links); onSaved gets the updated entry.
 */
export default function EntryLinks({ entry, terms, onSaved, onMessage }) {
  const links = entry.links ?? [];
  const [editing, setEditing] = useState(null); // null | { index: -1 (new) | n, url, label }
  const [toRemove, setToRemove] = useState(null); // index
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const urlRef = useRef(null);
  const formId = useId();

  // Switching to another entry (paging) closes an open form
  useEffect(() => {
    setEditing(null);
    setError('');
  }, [entry.id]);

  useEffect(() => {
    if (editing) urlRef.current?.focus();
  }, [editing?.index]); // eslint-disable-line react-hooks/exhaustive-deps

  async function save(nextLinks, successText) {
    setBusy(true);
    setError('');
    try {
      const updated = await saveLinks(entry.id, nextLinks);
      onSaved(updated);
      onMessage(successText);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const item = { url: editing.url.trim(), label: editing.label.trim() };
    if (!item.url) {
      setError('Bitte eine Adresse (URL) eingeben.');
      urlRef.current?.focus();
      return;
    }
    const isNew = editing.index === -1;
    const next = isNew ? [...links, item] : links.map((l, i) => (i === editing.index ? item : l));
    if (await save(next, isNew ? 'Link hinzugefügt.' : 'Link geändert.')) setEditing(null);
  }

  async function handleRemove() {
    const index = toRemove;
    await save(
      links.filter((_, i) => i !== index),
      'Link entfernt.',
    );
    setToRemove(null); // on an error the message appears in the section
  }

  const canAdd = links.length < MAX_LINKS;
  const startNew = () => {
    setError('');
    setEditing({ index: -1, url: '', label: '' });
  };

  const form = editing && (
    <form className="link-form" onSubmit={handleSubmit} aria-label={editing.index === -1 ? 'Link hinzufügen' : 'Link ändern'}>
      <Box className="link-form-fields">
        <TextField
          id={`${formId}-url`}
          inputRef={urlRef}
          size="small"
          label="Adresse (URL)"
          value={editing.url}
          onChange={(e) => setEditing({ ...editing, url: e.target.value })}
          placeholder="z. B. www.beispiel.at"
          error={Boolean(error)}
          slotProps={{ htmlInput: { inputMode: 'url', autoComplete: 'url', maxLength: 2000 } }}
        />
        <TextField
          id={`${formId}-label`}
          size="small"
          label="Bezeichnung (optional)"
          value={editing.label}
          onChange={(e) => setEditing({ ...editing, label: e.target.value })}
          placeholder="z. B. Service-Seite des Herstellers"
          slotProps={{ htmlInput: { maxLength: 150 } }}
        />
      </Box>
      {error && <Alert severity="error">{error}</Alert>}
      <Stack direction="row" className="button-row">
        <Button type="submit" size="small" variant="contained" disabled={busy}>
          {busy ? 'Wird gespeichert …' : editing.index === -1 ? 'Link speichern' : 'Änderung speichern'}
        </Button>
        <Button
          size="small"
          variant="outlined"
          color="inherit"
          startIcon={<X aria-hidden="true" size={14} />}
          onClick={() => {
            setEditing(null);
            setError('');
          }}
          disabled={busy}
        >
          Abbrechen
        </Button>
      </Stack>
    </form>
  );

  return (
    <section className="panel entry-links" aria-labelledby="title-links">
      <Stack direction="row" className="panel-head">
        <Typography variant="h2" id="title-links">Links</Typography>
        {canAdd && !editing && (
          <button type="button" className="btn btn-secondary btn-small" onClick={startNew}>
            <Plus aria-hidden="true" size={16} />
            Link hinzufügen
          </button>
        )}
      </Stack>

      {links.length === 0 && !editing && (
        <Typography variant="body1" className="links-empty">Noch keine Links – z. B. die Webseite eines Herstellers oder ein Online-Formular.</Typography>
      )}

      {links.length > 0 && (
        <List className="link-list">
          {links.map((l, i) =>
            editing?.index === i ? (
              <ListItem key={i}>{form}</ListItem>
            ) : (
              <ListItem key={i} className="link-item">
                <span className="link-icon" aria-hidden="true">
                  <Globe size={18} />
                </span>
                <span className="link-text">
                  <a href={l.url} target="_blank" rel="noopener noreferrer" className="link-title">
                    <Highlighted text={l.label || shortUrl(l.url)} terms={terms} />
                    <ExternalLink aria-hidden="true" size={14} className="link-external" />
                    <span className="sr-only"> (öffnet in neuem Tab)</span>
                  </a>
                  {/* Address under the label (shortened); the printout shows it in full */}
                  {l.label && (
                    <span className="link-url" title={l.url}>
                      {shortUrl(l.url)}
                    </span>
                  )}
                  <span className="link-url-print print-only">{l.url}</span>
                </span>
                {!editing && (
                  <span className="link-actions">
                    <button
                      type="button"
                      className="icon-button neutral"
                      onClick={() => {
                        setError('');
                        setEditing({ index: i, url: l.url, label: l.label });
                      }}
                      aria-label={`Link „${l.label || shortUrl(l.url)}“ ändern`}
                      title="Ändern"
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => setToRemove(i)}
                      aria-label={`Link „${l.label || shortUrl(l.url)}“ entfernen`}
                      title="Entfernen"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </span>
                )}
              </ListItem>
            ),
          )}
        </List>
      )}

      {editing?.index === -1 && form}

      <ConfirmDialog
        isOpen={toRemove != null}
        title="Link entfernen?"
        Icon={Link2}
        confirmText="Entfernen"
        busy={busy}
        onConfirm={handleRemove}
        onCancel={() => setToRemove(null)}
      >
        {toRemove != null && links[toRemove] && (
          <Typography variant="body1">
            Der Link <strong>„{links[toRemove].label || shortUrl(links[toRemove].url)}“</strong> wird aus diesem Eintrag
            entfernt. Die Webseite selbst bleibt natürlich bestehen.
          </Typography>
        )}
      </ConfirmDialog>
    </section>
  );
}
