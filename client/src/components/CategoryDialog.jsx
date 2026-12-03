import { useId, useRef, useState } from 'react';
import { Tags } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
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
          <span className="confirm-icon confirm-icon-neutral" aria-hidden="true">
            <Tags size={22} />
          </span>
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

        <fieldset className="choice-field">
          <legend>Symbol</legend>
          <div className="icon-choices">
            {CATEGORY_ICONS.map((key) => {
              const Icon = CATEGORY_ICON_COMPONENTS[key];
              return (
                <label key={key} className="icon-choice" title={CATEGORY_ICON_LABELS[key]}>
                  <input
                    type="radio"
                    name={`${id}-icon`}
                    value={key}
                    checked={values.icon === key}
                    onChange={set('icon')}
                    className="sr-only"
                  />
                  <Icon aria-hidden="true" size={20} />
                  <span className="sr-only">{CATEGORY_ICON_LABELS[key]}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="choice-field">
          <legend>Farbe</legend>
          <div className="tone-choices">
            {CATEGORY_TONES.map((tone) => (
              <label key={tone} className={`tone-choice tone-${tone}`}>
                <input
                  type="radio"
                  name={`${id}-tone`}
                  value={tone}
                  checked={values.tone === tone}
                  onChange={set('tone')}
                  className="sr-only"
                />
                {CATEGORY_TONE_LABELS[tone]}
              </label>
            ))}
          </div>
        </fieldset>

        <Stack direction="row" className="category-preview">
          <span className="hint">Vorschau:</span>
          <span className={`category-label tone-${values.tone}`}>
            <PreviewIcon aria-hidden="true" size={14} strokeWidth={2.25} />
            {values.name.trim() || 'Name'}
          </span>
        </Stack>

        <ButtonRow className="confirm-buttons">
          <SecondaryButton onClick={onClose} disabled={busy}>
            Abbrechen
          </SecondaryButton>
          <Button type="submit" variant="contained" disabled={busy}>
            {busy ? 'Wird gespeichert …' : category ? 'Änderungen speichern' : 'Kategorie anlegen'}
          </Button>
        </ButtonRow>
      </Box>
    </AppDialog>
  );
}
