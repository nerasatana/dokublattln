import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { ExternalLink, Globe, Link2, Pencil, Plus, Trash2, X } from 'lucide-react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import { saveLinks } from '../api.ts';
import ConfirmDialog from './ConfirmDialog.tsx';
import Highlighted from './Highlighted.tsx';
import ButtonRow from './ButtonRow.tsx';
import { LinkLabelField, UrlField } from './LinkInputs.tsx';
import { MAX_LINKS } from '#shared/links.ts';
import IconAction from './IconAction.tsx';
import { errorMessage } from '../helpers.ts';
import StyledVisuallyHidden from './shared/StyledVisuallyHidden.tsx';
import { StyledPanelHead } from './shared/StyledPanel.tsx';
import {
  StyledEntryLinks,
  StyledLinkActions,
  StyledLinkForm,
  StyledLinkFormFields,
  StyledLinkIcon,
  StyledLinkItem,
  StyledLinkList,
  StyledLinksEmpty,
  StyledLinkText,
  StyledLinkTitle,
  StyledLinkUrl,
  StyledLinkUrlPrint,
} from './StyledEntryLinks.tsx';
import type { Entry, Link as EntryLink } from '#shared/types.ts';

interface EntryLinksProps {
  entry: Entry;
  terms?: string[];
  onSaved: (entry: Entry) => void;
  onMessage: (text: string) => void;
}

const shortUrl = (url: string) => {
  try {
    const u = new URL(url);
    const rest = (u.pathname + u.search).replace(/\/$/, '');
    return u.host.replace(/^www\./, '') + (rest === '/' ? '' : rest);
  } catch {
    return url;
  }
};

const EntryLinks = ({ entry, terms, onSaved, onMessage }: EntryLinksProps) => {
  const { t } = useTranslation();
  const links = entry.links ?? [];
  // index -1 = new link
  const [editing, setEditing] = useState<{ index: number; url: string; label: string } | null>(null);
  const [toRemove, setToRemove] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const urlRef = useRef<HTMLInputElement>(null);
  const formId = useId();

  useEffect(() => {
    setEditing(null);
    setError('');
  }, [entry.id]);

  useEffect(() => {
    if (editing) urlRef.current?.focus();
  }, [editing?.index]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (nextLinks: EntryLink[], successText: string) => {
    setBusy(true);
    setError('');
    try {
      const updated = await saveLinks(entry.id, nextLinks);
      onSaved(updated);
      onMessage(successText);
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const item = { url: editing.url.trim(), label: editing.label.trim() };
    if (!item.url) {
      setError(t('links.urlRequired'));
      urlRef.current?.focus();
      return;
    }
    const isNew = editing.index === -1;
    const next = isNew ? [...links, item] : links.map((l, i) => (i === editing.index ? item : l));
    if (await save(next, isNew ? t('links.added') : t('links.changed'))) setEditing(null);
  };

  const handleRemove = async () => {
    const index = toRemove;
    await save(
      links.filter((_, i) => i !== index),
      t('links.removed'),
    );
    setToRemove(null);
  };

  const canAdd = links.length < MAX_LINKS;
  const startNew = () => {
    setError('');
    setEditing({ index: -1, url: '', label: '' });
  };

  const form = editing && (
    <StyledLinkForm onSubmit={handleSubmit} aria-label={editing.index === -1 ? t('links.add') : t('links.edit')}>
      <StyledLinkFormFields>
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
      </StyledLinkFormFields>
      {error && <Alert severity='error'>{error}</Alert>}
      <ButtonRow>
        <Button type='submit' size='small' variant='contained' loading={busy}>
          {editing.index === -1 ? t('links.save') : t('links.saveChange')}
        </Button>
        <Button
          variant='outlined'
          color='inherit'
          size='small'
          startIcon={<X aria-hidden='true' size={14} />}
          onClick={() => {
            setEditing(null);
            setError('');
          }}
          disabled={busy}
        >
          {t('common.cancel')}
        </Button>
      </ButtonRow>
    </StyledLinkForm>
  );

  return (
    <StyledEntryLinks component='section' variant='outlined' aria-labelledby='title-links'>
      <StyledPanelHead>
        <Typography variant='h2' id='title-links'>
          {t('links.label')}
        </Typography>
        {canAdd && !editing && (
          <Button
            variant='outlined'
            color='inherit'
            size='small'
            startIcon={<Plus aria-hidden='true' size={16} />}
            onClick={startNew}
          >
            {t('links.add')}
          </Button>
        )}
      </StyledPanelHead>

      {links.length === 0 && !editing && <StyledLinksEmpty>{t('links.empty')}</StyledLinksEmpty>}

      {links.length > 0 && (
        <StyledLinkList>
          {links.map((l, i) =>
            editing?.index === i ? (
              <ListItem key={i}>{form}</ListItem>
            ) : (
              <StyledLinkItem key={i}>
                <StyledLinkIcon aria-hidden='true'>
                  <Globe size={18} />
                </StyledLinkIcon>
                <StyledLinkText>
                  <StyledLinkTitle href={l.url} target='_blank' rel='noopener noreferrer' underline='hover'>
                    <Highlighted text={l.label || shortUrl(l.url)} terms={terms} />
                    <ExternalLink aria-hidden='true' size={14} />
                    <StyledVisuallyHidden component='span'> {t('common.opensInNewTab')}</StyledVisuallyHidden>
                  </StyledLinkTitle>
                  {l.label && <StyledLinkUrl title={l.url}>{shortUrl(l.url)}</StyledLinkUrl>}
                  <StyledLinkUrlPrint>{l.url}</StyledLinkUrlPrint>
                </StyledLinkText>
                {!editing && (
                  <StyledLinkActions>
                    <IconAction
                      label={t('links.editNamed', { name: l.label || shortUrl(l.url) })}
                      title={t('common.edit')}
                      onClick={() => {
                        setError('');
                        setEditing({ index: i, url: l.url, label: l.label });
                      }}
                    >
                      <Pencil size={16} aria-hidden='true' />
                    </IconAction>
                    <IconAction
                      tone='danger'
                      label={t('links.removeNamed', { name: l.label || shortUrl(l.url) })}
                      title={t('common.remove')}
                      onClick={() => setToRemove(i)}
                    >
                      <Trash2 size={16} aria-hidden='true' />
                    </IconAction>
                  </StyledLinkActions>
                )}
              </StyledLinkItem>
            ),
          )}
        </StyledLinkList>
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
              i18nKey='links.removeText'
              values={{ name: links[toRemove].label || shortUrl(links[toRemove].url) }}
              components={{ strong: <Box component='strong' /> }}
            />
          </Typography>
        )}
      </ConfirmDialog>
    </StyledEntryLinks>
  );
};

export default EntryLinks;
