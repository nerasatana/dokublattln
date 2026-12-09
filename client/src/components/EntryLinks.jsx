import { useEffect, useId, useRef, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { ExternalLink, Globe, Link2, Pencil, Plus, Trash2, X } from 'lucide-react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { saveLinks } from '../api.js';
import ConfirmDialog from './ConfirmDialog.jsx';
import Highlighted from './Highlighted.jsx';
import ButtonRow from './ButtonRow.jsx';
import SecondaryButton from './SecondaryButton.jsx';
import { LinkLabelField, UrlField } from './LinkInputs.jsx';
import { MAX_LINKS } from '#shared/links.js';
import IconAction from './IconAction.jsx';

function shortUrl(url) {
  try {
    const u = new URL(url);
    const rest = (u.pathname + u.search).replace(/\/$/, '');
    return u.host.replace(/^www\./, '') + (rest === '/' ? '' : rest);
  } catch {
    return url;
  }
}

export default function EntryLinks({ entry, terms, onSaved, onMessage }) {
  const { t } = useTranslation();
  const links = entry.links ?? [];
  const [editing, setEditing] = useState(null); // null | { index: -1 (new) | n, url, label }
  const [toRemove, setToRemove] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const urlRef = useRef(null);
  const formId = useId();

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
      setError(t('links.urlRequired'));
      urlRef.current?.focus();
      return;
    }
    const isNew = editing.index === -1;
    const next = isNew ? [...links, item] : links.map((l, i) => (i === editing.index ? item : l));
    if (await save(next, isNew ? t('links.added') : t('links.changed'))) setEditing(null);
  }

  async function handleRemove() {
    const index = toRemove;
    await save(
      links.filter((_, i) => i !== index),
      t('links.removed'),
    );
    setToRemove(null);
  }

  const canAdd = links.length < MAX_LINKS;
  const startNew = () => {
    setError('');
    setEditing({ index: -1, url: '', label: '' });
  };

  const form = editing && (
    <form
      className="link-form"
      onSubmit={handleSubmit}
      aria-label={editing.index === -1 ? t('links.add') : t('links.edit')}
    >
      <Box className="link-form-fields">
        <UrlField
          id={`${formId}-url`}
          inputRef={urlRef}
          label={t('links.urlFull')}
          value={editing.url}
          onChange={(e) => setEditing({ ...editing, url: e.target.value })}
          error={Boolean(error)}
        />
        <LinkLabelField
          id={`${formId}-label`}
          label={t('links.labelOptional')}
          value={editing.label}
          onChange={(e) => setEditing({ ...editing, label: e.target.value })}
          placeholder={t('links.labelPlaceholder')}
        />
      </Box>
      {error && <Alert severity="error">{error}</Alert>}
      <ButtonRow>
        <Button type="submit" size="small" variant="contained" loading={busy}>
          {editing.index === -1 ? t('links.save') : t('links.saveChange')}
        </Button>
        <SecondaryButton
          size="small"
          startIcon={<X aria-hidden="true" size={14} />}
          onClick={() => {
            setEditing(null);
            setError('');
          }}
          disabled={busy}
        >
          {t('common.cancel')}
        </SecondaryButton>
      </ButtonRow>
    </form>
  );

  return (
    <section className="panel entry-links" aria-labelledby="title-links">
      <Stack direction="row" className="panel-head">
        <Typography variant="h2" id="title-links">
          {t('links.label')}
        </Typography>
        {canAdd && !editing && (
          <SecondaryButton size="small" startIcon={<Plus aria-hidden="true" size={16} />} onClick={startNew}>
            {t('links.add')}
          </SecondaryButton>
        )}
      </Stack>

      {links.length === 0 && !editing && <Typography className="links-empty">{t('links.empty')}</Typography>}

      {links.length > 0 && (
        <List className="link-list">
          {links.map((l, i) =>
            editing?.index === i ? (
              <ListItem key={i}>{form}</ListItem>
            ) : (
              <ListItem key={i} className="link-item">
                <Box component="span" className="link-icon" aria-hidden="true">
                  <Globe size={18} />
                </Box>
                <Box component="span" className="link-text">
                  <Link href={l.url} target="_blank" rel="noopener noreferrer" className="link-title">
                    <Highlighted text={l.label || shortUrl(l.url)} terms={terms} />
                    <ExternalLink aria-hidden="true" size={14} className="link-external" />
                    <Box component="span" className="sr-only">
                      {' '}
                      {t('common.opensInNewTab')}
                    </Box>
                  </Link>
                  {l.label && (
                    <Box component="span" className="link-url" title={l.url}>
                      {shortUrl(l.url)}
                    </Box>
                  )}
                  <Box component="span" className="link-url-print print-only">
                    {l.url}
                  </Box>
                </Box>
                {!editing && (
                  <Box component="span" className="link-actions">
                    <IconAction
                      label={t('links.editNamed', { name: l.label || shortUrl(l.url) })}
                      title={t('common.edit')}
                      onClick={() => {
                        setError('');
                        setEditing({ index: i, url: l.url, label: l.label });
                      }}
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </IconAction>
                    <IconAction
                      tone="danger"
                      label={t('links.removeNamed', { name: l.label || shortUrl(l.url) })}
                      title={t('common.remove')}
                      onClick={() => setToRemove(i)}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </IconAction>
                  </Box>
                )}
              </ListItem>
            ),
          )}
        </List>
      )}

      {editing?.index === -1 && form}

      <ConfirmDialog
        isOpen={toRemove != null}
        title={t('links.removeTitle')}
        Icon={Link2}
        confirmText={t('common.remove')}
        busy={busy}
        onConfirm={handleRemove}
        onCancel={() => setToRemove(null)}
      >
        {toRemove != null && links[toRemove] && (
          <Typography>
            <Trans
              i18nKey="links.removeText"
              values={{ name: links[toRemove].label || shortUrl(links[toRemove].url) }}
              components={{ strong: <strong /> }}
            />
          </Typography>
        )}
      </ConfirmDialog>
    </section>
  );
}
