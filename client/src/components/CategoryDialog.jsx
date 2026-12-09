import { useId, useRef, useState } from 'react';
import { Tags } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ChoiceField, { IconLabel } from './ChoiceField.jsx';
import AppDialog from './AppDialog.jsx';
import ButtonRow from './ButtonRow.jsx';
import Message from './Message.jsx';
import SecondaryButton from './SecondaryButton.jsx';
import { CATEGORY_ICON_COMPONENTS, CATEGORY_ICON_LABELS, CATEGORY_TONE_LABELS } from '../categoryStyle.jsx';
import { CATEGORY_ICONS, CATEGORY_TONES, MAX_CATEGORY_NAME_LENGTH } from '../../../shared/categories.js';

/**
 * Add (category = null) or change a category. onSave({ name, icon, tone }) returns an error text or ''.
 * Mount it with a new key for every opening so it starts from the given values.
 */
export default function CategoryDialog({ open, category, onSave, onClose }) {
  const id = useId();
  const nameRef = useRef(null);
  const [values, setValues] = useState({
    name: category?.name ?? '',
    icon: category?.icon ?? 'folder',
    tone: category?.tone ?? 'blue',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (field) => (event) => setValues((v) => ({ ...v, [field]: event.target.value }));
  const renamed = category && values.name.trim() !== category.name;
  const PreviewIcon = CATEGORY_ICON_COMPONENTS[values.icon];

  async function submit(event) {
    event.preventDefault();
    if (!values.name.trim()) {
      setError('Bitte einen Namen für die Kategorie eingeben.');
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
          <Box component="span" className="confirm-icon confirm-icon-neutral" aria-hidden="true">
            <Tags size={22} />
          </Box>
          <Typography variant="h2" id={`${id}-title`}>
            {category ? 'Kategorie bearbeiten' : 'Neue Kategorie'}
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
          helperText={
            renamed && category.count > 0
              ? `${category.count === 1 ? 'Der Eintrag wird' : `Alle ${category.count} Einträge werden`} auf den neuen Namen umgestellt.`
              : ' '
          }
          slotProps={{ htmlInput: { maxLength: MAX_CATEGORY_NAME_LENGTH } }}
        />

        <ChoiceField
          label="Symbol"
          name={`${id}-icon`}
          value={values.icon}
          onChange={set('icon')}
          className="icon-choices"
          options={CATEGORY_ICONS.map((key) => {
            const Icon = CATEGORY_ICON_COMPONENTS[key];
            const label = CATEGORY_ICON_LABELS[key];
            return {
              value: key,
              label: <IconLabel Icon={Icon} label={label} />,
              className: 'icon-choice',
              title: label,
            };
          })}
        />

        <ChoiceField
          label="Farbe"
          name={`${id}-tone`}
          value={values.tone}
          onChange={set('tone')}
          className="tone-choices"
          options={CATEGORY_TONES.map((tone) => ({
            value: tone,
            label: CATEGORY_TONE_LABELS[tone],
            className: `tone-choice tone-${tone}`,
          }))}
        />

        <Stack direction="row" className="category-preview">
          <Box component="span" className="hint">
            Vorschau:
          </Box>
          <Box component="span" className={`category-label tone-${values.tone}`}>
            <PreviewIcon aria-hidden="true" size={14} strokeWidth={2.25} />
            {values.name.trim() || 'Name'}
          </Box>
        </Stack>

        <ButtonRow className="confirm-buttons">
          <SecondaryButton onClick={onClose} disabled={busy}>
            Abbrechen
          </SecondaryButton>
          <Button type="submit" variant="contained" loading={busy}>
            {category ? 'Änderungen speichern' : 'Kategorie anlegen'}
          </Button>
        </ButtonRow>
      </Box>
    </AppDialog>
  );
}
