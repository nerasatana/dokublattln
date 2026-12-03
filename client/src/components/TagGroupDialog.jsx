import { useId, useRef, useState } from 'react';
import { FolderTree } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AppDialog from './AppDialog.jsx';
import ButtonRow from './ButtonRow.jsx';
import Message from './Message.jsx';
import SecondaryButton from './SecondaryButton.jsx';
import { groupStyle } from '../tagGroupStyle.js';
import { MAX_TAG_GROUP_NAME_LENGTH, TAG_GROUP_ICONS } from '../../../shared/tagGroups.js';

/**
 * Add (group = null) or change a tag group. onSave({ name, icon }) returns an error text or ''.
 * Mount it with a new key for every opening so it starts from the given values.
 */
export default function TagGroupDialog({ open, group, onSave, onClose }) {
  const id = useId();
  const nameRef = useRef(null);
  const [values, setValues] = useState({ name: group?.name ?? '', icon: group?.icon ?? 'tag' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (field) => (event) => setValues((v) => ({ ...v, [field]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    if (!values.name.trim()) {
      setError('Bitte einen Namen für die Gruppe eingeben.');
      nameRef.current?.focus();
      return;
    }
    setBusy(true);
    const message = await onSave({ ...values, name: values.name.trim() });
    setBusy(false);
    if (message) setError(message);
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
      <Box component="form" className="confirm-body category-dialog" onSubmit={submit} noValidate>
        <Stack direction="row" className="confirm-head">
          <span className="confirm-icon confirm-icon-neutral" aria-hidden="true">
            <FolderTree size={22} />
          </span>
          <Typography variant="h2" id={`${id}-title`}>
            {group ? 'Tag-Gruppe bearbeiten' : 'Neue Tag-Gruppe'}
          </Typography>
        </Stack>

        <Message>{error}</Message>

        <TextField
          label="Name"
          required
          value={values.name}
          onChange={set('name')}
          inputRef={nameRef}
          error={Boolean(error) && !values.name.trim()}
          helperText={group?.tags.length ? 'Die Tags der Gruppe bleiben darin.' : ' '}
          slotProps={{ htmlInput: { maxLength: MAX_TAG_GROUP_NAME_LENGTH } }}
        />

        <fieldset className="choice-field">
          <legend>Symbol</legend>
          <div className="icon-choices">
            {TAG_GROUP_ICONS.map((key) => {
              const { Icon, label } = groupStyle(key);
              return (
                <label key={key} className="icon-choice" title={label}>
                  <input
                    type="radio"
                    name={`${id}-icon`}
                    value={key}
                    checked={values.icon === key}
                    onChange={set('icon')}
                    className="sr-only"
                  />
                  <Icon aria-hidden="true" size={20} />
                  <span className="sr-only">{label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <ButtonRow className="confirm-buttons">
          <SecondaryButton onClick={onClose} disabled={busy}>
            Abbrechen
          </SecondaryButton>
          <Button type="submit" variant="contained" loading={busy}>
            {group ? 'Änderungen speichern' : 'Gruppe anlegen'}
          </Button>
        </ButtonRow>
      </Box>
    </AppDialog>
  );
}
