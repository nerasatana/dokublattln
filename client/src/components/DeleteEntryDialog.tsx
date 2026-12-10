import { Trans, useTranslation } from 'react-i18next';
import { Trash2 } from 'lucide-react';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import ConfirmDialog from './ConfirmDialog.tsx';
import type { Entry } from '#shared/types.ts';

interface DeleteEntryDialogProps {
  entry: Entry;
  isOpen: boolean;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Asks before an entry with its photos and PDFs goes to the trash. */
const DeleteEntryDialog = ({ entry, isOpen, busy, onConfirm, onCancel }: DeleteEntryDialogProps) => {
  const { t } = useTranslation();
  const photoCount = entry.photos.length;
  return (
    <ConfirmDialog
      isOpen={isOpen}
      title={t('deleteEntry.title', { title: entry.title })}
      Icon={Trash2}
      confirmText={t('deleteEntry.confirm')}
      busy={busy}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <Typography>{t('deleteEntry.intro')}</Typography>
      <List className='confirm-list'>
        <ListItem>{t('deleteEntry.entry')}</ListItem>
        {photoCount > 0 && <ListItem>{t('deleteEntry.photos', { count: photoCount })}</ListItem>}
        {entry.attachments.length > 0 && (
          <ListItem>
            {t('deleteEntry.attachments', { count: entry.attachments.length })}{' '}
            {entry.attachments.map((a) => a.name).join(', ')}
          </ListItem>
        )}
      </List>
      <Typography>
        <Trans i18nKey='deleteEntry.restore' components={{ strong: <strong />, code: <code /> }} />
      </Typography>
    </ConfirmDialog>
  );
};

export default DeleteEntryDialog;
