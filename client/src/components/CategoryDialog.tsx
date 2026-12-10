import { useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Tags } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ChoiceField, { IconLabel } from './ChoiceField.tsx';
import AppDialog from './AppDialog.tsx';
import ButtonRow from './ButtonRow.tsx';
import Message from './Message.tsx';
import SecondaryButton from './SecondaryButton.tsx';
import { CATEGORY_ICON_COMPONENTS } from '../categoryStyle.tsx';
import { CATEGORY_ICONS, CATEGORY_TONES, MAX_CATEGORY_NAME_LENGTH } from '#shared/categories.ts';
import type { Category, CategoryWithCount } from '#shared/types.ts';

interface CategoryDialogProps {
  open: boolean;
  category: CategoryWithCount | null;
  onSave: (values: Category) => Promise<string>;
  onClose: () => void;
}

/**
 * Add (category = null) or change a category. onSave({ name, icon, tone }) returns an error text or ''.
 * Mount it with a new key for every opening so it starts from the given values.
 */
export default function CategoryDialog({ open, category, onSave, onClose }: CategoryDialogProps) {
  const { t } = useTranslation();
  const id = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState({
    name: category?.name ?? '',
    icon: category?.icon ?? 'folder',
    tone: category?.tone ?? 'blue',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (field: 'name' | 'icon' | 'tone') => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [field]: event.target.value }));
  const renamed = category && values.name.trim() !== category.name;
  const PreviewIcon = CATEGORY_ICON_COMPONENTS[values.icon];

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!values.name.trim()) {
      setError(t('categories.dialog.nameMissing'));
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
            {category ? t('categories.dialog.editTitle') : t('categories.dialog.newTitle')}
          </Typography>
        </Stack>

        <Message>{error}</Message>

        <TextField
          label={t('common.name')}
          required
          value={values.name}
          onChange={set('name')}
          inputRef={nameRef}
          error={Boolean(error) && !values.name.trim()}
          helperText={
            renamed && category.count > 0 ? t('categories.dialog.renameHint', { count: category.count }) : ' '
          }
          slotProps={{ htmlInput: { maxLength: MAX_CATEGORY_NAME_LENGTH } }}
        />

        <ChoiceField
          label={t('common.icon')}
          name={`${id}-icon`}
          value={values.icon}
          onChange={set('icon')}
          className="icon-choices"
          options={CATEGORY_ICONS.map((key) => {
            const Icon = CATEGORY_ICON_COMPONENTS[key];
            const label = t(`icons.${key}`);
            return {
              value: key,
              label: <IconLabel Icon={Icon} label={label} />,
              className: 'icon-choice',
              title: label,
            };
          })}
        />

        <ChoiceField
          label={t('common.colour')}
          name={`${id}-tone`}
          value={values.tone}
          onChange={set('tone')}
          className="tone-choices"
          options={CATEGORY_TONES.map((tone) => ({
            value: tone,
            label: t(`tones.${tone}`),
            className: `tone-choice tone-${tone}`,
          }))}
        />

        <Stack direction="row" className="category-preview">
          <Box component="span" className="hint">
            {t('categories.dialog.preview')}
          </Box>
          <Box component="span" className={`category-label tone-${values.tone}`}>
            <PreviewIcon aria-hidden="true" size={14} strokeWidth={2.25} />
            {values.name.trim() || t('common.name')}
          </Box>
        </Stack>

        <ButtonRow className="confirm-buttons">
          <SecondaryButton onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </SecondaryButton>
          <Button type="submit" variant="contained" loading={busy}>
            {category ? t('common.saveChanges') : t('categories.dialog.create')}
          </Button>
        </ButtonRow>
      </Box>
    </AppDialog>
  );
}
