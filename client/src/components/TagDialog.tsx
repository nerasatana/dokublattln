import { useId, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Tag } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AppDialog from './AppDialog.tsx';
import ButtonRow from './ButtonRow.tsx';
import Message from './Message.tsx';
import SecondaryButton from './SecondaryButton.tsx';
import { MAX_TAG_LENGTH } from '#shared/limits.ts';
import type { TagInfo } from '#shared/types.ts';

interface TagDialogProps {
  open: boolean;
  tag: TagInfo | null;
  allTags: TagInfo[];
  groups: string[];
  group?: string;
  onSave: (values: { name: string; group?: string }) => Promise<string>;
  onClose: () => void;
}

const sameKey = (t: string) => t.toLocaleLowerCase('de');

/**
 * Add (tag = null) or change a tag; renaming to another tag's name merges both. groups: names of
 * the tag groups, group: the tag's group ('' = none). onSave({ name, group? }) returns an error text or ''.
 */
export default function TagDialog({ open, tag, allTags, groups, group = '', onSave, onClose }: TagDialogProps) {
  const { t } = useTranslation();
  const id = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(tag?.tag ?? '');
  const [chosenGroup, setChosenGroup] = useState(group);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const trimmed = name.replace(/\s+/g, ' ').trim();
  const mergeWith = allTags.find((other) => other !== tag && sameKey(other.tag) === sameKey(trimmed));

  let hint = ' ';
  if (!tag) hint = mergeWith ? t('tagDialog.exists', { tag: mergeWith.tag }) : t('tagDialog.newHint');
  else if (mergeWith) hint = t('tagDialog.mergeHint', { tag: mergeWith.tag });
  else if (trimmed && trimmed !== tag.tag && tag.count > 0) hint = t('tagDialog.renameHint', { count: tag.count });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const message = !trimmed
      ? t('tagDialog.nameMissing')
      : trimmed.includes(',')
        ? t('tagDialog.noComma')
        : !tag && mergeWith
          ? t('tagDialog.alreadyExists', { tag: mergeWith.tag })
          : '';
    if (message) {
      setError(message);
      nameRef.current?.focus();
      return;
    }
    const groupChanged = chosenGroup !== group;
    if (trimmed === tag?.tag && !groupChanged) return onClose();
    setBusy(true);
    const serverMessage = await onSave({ name: trimmed, ...(groupChanged ? { group: chosenGroup } : {}) });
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
          <Box component="span" className="confirm-icon confirm-icon-neutral" aria-hidden="true">
            <Tag size={22} />
          </Box>
          <Typography variant="h2" id={`${id}-title`}>
            {tag ? t('tagDialog.edit') : t('tagDialog.new')}
          </Typography>
        </Stack>

        <Message>{error}</Message>

        <TextField
          label={t('common.name')}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          inputRef={nameRef}
          error={Boolean(error) || (!tag && Boolean(mergeWith))}
          helperText={hint}
          slotProps={{ htmlInput: { maxLength: MAX_TAG_LENGTH } }}
        />

        <TextField
          select
          label={t('tagDialog.group')}
          value={chosenGroup}
          onChange={(event) => setChosenGroup(event.target.value)}
          helperText={t('tagDialog.groupHelp')}
        >
          <MenuItem value="">{t('tagDialog.noGroup')}</MenuItem>
          {groups.map((g) => (
            <MenuItem key={g} value={g}>
              {g}
            </MenuItem>
          ))}
        </TextField>

        <ButtonRow className="confirm-buttons">
          <SecondaryButton onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </SecondaryButton>
          <Button type="submit" variant="contained" loading={busy}>
            {!tag ? t('tagDialog.create') : mergeWith ? t('tagDialog.merge') : t('common.save')}
          </Button>
        </ButtonRow>
      </Box>
    </AppDialog>
  );
}
