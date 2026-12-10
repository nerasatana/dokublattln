import { useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { FolderTree } from 'lucide-react';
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
import { groupStyle } from '../tagGroupStyle.ts';
import { MAX_TAG_GROUP_NAME_LENGTH, TAG_GROUP_ICONS } from '#shared/tagGroups.ts';
import type { TagGroup } from '#shared/types.ts';

/**
 * Add (group = null) or change a tag group. onSave({ name, icon }) returns an error text or ''.
 * Mount it with a new key for every opening so it starts from the given values.
 */
interface TagGroupDialogProps {
  open: boolean;
  group: TagGroup | null;
  onSave: (values: { name: string; icon: string }) => Promise<string>;
  onClose: () => void;
}

export default function TagGroupDialog({ open, group, onSave, onClose }: TagGroupDialogProps) {
  const { t } = useTranslation();
  const id = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState({ name: group?.name ?? '', icon: group?.icon ?? 'tag' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (field: 'name' | 'icon') => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [field]: event.target.value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!values.name.trim()) {
      setError(t('tagGroups.dialog.nameMissing'));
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
            <FolderTree size={22} />
          </Box>
          <Typography variant="h2" id={`${id}-title`}>
            {group ? t('tagGroups.dialog.editTitle') : t('tagGroups.dialog.newTitle')}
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
          helperText={group?.tags.length ? t('tagGroups.dialog.tagsStay') : ' '}
          slotProps={{ htmlInput: { maxLength: MAX_TAG_GROUP_NAME_LENGTH } }}
        />

        <ChoiceField
          label={t('common.icon')}
          name={`${id}-icon`}
          value={values.icon}
          onChange={set('icon')}
          className="icon-choices"
          options={TAG_GROUP_ICONS.map((key) => {
            const { Icon } = groupStyle(key);
            const label = t(`icons.${key}`);
            return {
              value: key,
              label: <IconLabel Icon={Icon} label={label} />,
              className: 'icon-choice',
              title: label,
            };
          })}
        />

        <ButtonRow className="confirm-buttons">
          <SecondaryButton onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </SecondaryButton>
          <Button type="submit" variant="contained" loading={busy}>
            {group ? t('common.saveChanges') : t('tagGroups.dialog.create')}
          </Button>
        </ButtonRow>
      </Box>
    </AppDialog>
  );
}
