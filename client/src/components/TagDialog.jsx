import { useId, useRef, useState } from 'react';
import { Tag } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AppDialog from './AppDialog.jsx';
import ButtonRow from './ButtonRow.jsx';
import Message from './Message.jsx';
import SecondaryButton from './SecondaryButton.jsx';
import { MAX_TAG_LENGTH } from '../../../shared/limits.js';

const sameKey = (t) => t.toLocaleLowerCase('de');

/**
 * Add (tag = null) or rename a tag; renaming to another tag's name merges both.
 * onSave(name) returns an error text or ''.
 */
export default function TagDialog({ open, tag, allTags, onSave, onClose }) {
  const id = useId();
  const nameRef = useRef(null);
  const [name, setName] = useState(tag?.tag ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const trimmed = name.replace(/\s+/g, ' ').trim();
  const mergeWith = allTags.find((t) => t !== tag && sameKey(t.tag) === sameKey(trimmed));

  let hint = ' ';
  if (!tag) hint = mergeWith ? `„${mergeWith.tag}“ gibt es schon.` : 'Der Tag kann danach in Einträgen gewählt werden.';
  else if (mergeWith) hint = `„${mergeWith.tag}“ gibt es schon – beide Tags werden zu einem zusammengeführt.`;
  else if (trimmed && trimmed !== tag.tag)
    hint = `${tag.count === 1 ? 'Der Eintrag wird' : `Alle ${tag.count} Einträge werden`} auf den neuen Namen umgestellt.`;

  async function submit(event) {
    event.preventDefault();
    const message = !trimmed
      ? 'Bitte einen Namen für den Tag eingeben.'
      : trimmed.includes(',')
        ? 'Ein Tag darf kein Komma enthalten.'
        : !tag && mergeWith
          ? `Den Tag „${mergeWith.tag}“ gibt es schon.`
          : '';
    if (message) {
      setError(message);
      nameRef.current?.focus();
      return;
    }
    if (trimmed === tag?.tag) return onClose();
    setBusy(true);
    const serverMessage = await onSave(trimmed);
    setBusy(false);
    if (serverMessage) setError(serverMessage);
  }

  return (
    <AppDialog
      open={open}
      busy={busy}
      onClose={onClose}
      initialFocusRef={nameRef}
      aria-labelledby={`${id}-title`}
      fullWidth
    >
      <Box component="form" className="confirm-body tag-dialog" onSubmit={submit} noValidate>
        <Stack direction="row" className="confirm-head">
          <span className="confirm-icon confirm-icon-neutral" aria-hidden="true">
            <Tag size={22} />
          </span>
          <Typography variant="h2" id={`${id}-title`}>
            {tag ? 'Tag umbenennen' : 'Neuer Tag'}
          </Typography>
        </Stack>

        <Message>{error}</Message>

        <TextField
          label="Name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          inputRef={nameRef}
          error={Boolean(error) || (!tag && Boolean(mergeWith))}
          helperText={hint}
          slotProps={{ htmlInput: { maxLength: MAX_TAG_LENGTH } }}
        />

        <ButtonRow className="confirm-buttons">
          <SecondaryButton onClick={onClose} disabled={busy}>
            Abbrechen
          </SecondaryButton>
          <Button type="submit" variant="contained" loading={busy}>
            {!tag ? 'Tag anlegen' : mergeWith ? 'Zusammenführen' : 'Umbenennen'}
          </Button>
        </ButtonRow>
      </Box>
    </AppDialog>
  );
}
