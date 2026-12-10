import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArchiveRestore, Trash2, X } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { trashFileUrl, loadTrashEntry } from '../api.ts';
import { errorMessage, formatDate } from '../helpers.ts';
import { CategoryLabel } from '../categoryStyle.tsx';
import AttachmentList from './AttachmentList.tsx';
import MarkdownText from './MarkdownText.tsx';
import Loading from './Loading.tsx';
import Message from './Message.tsx';
import AppDialog from './AppDialog.tsx';
import ButtonRow from './ButtonRow.tsx';
import TagChips from './TagChips.tsx';
import IconAction from './IconAction.tsx';
import type { Entry, TrashEntrySummary } from '#shared/types.ts';

interface TrashPreviewProps {
  entry: TrashEntrySummary | null;
  onClose: () => void;
  onRestore: (entry: TrashEntrySummary) => void;
  onDelete: (entry: TrashEntrySummary) => void;
  busy: boolean;
}

const TrashPreview = ({ entry, onClose, onRestore, onDelete, busy }: TrashPreviewProps) => {
  const { t } = useTranslation();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [fullEntry, setFullEntry] = useState<Entry | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!entry) return;
    let cancelled = false;
    setFullEntry(null);
    setError('');
    loadTrashEntry(entry.id)
      .then((e) => !cancelled && setFullEntry(e))
      .catch((err) => !cancelled && setError(errorMessage(err)));
    return () => {
      cancelled = true;
    };
  }, [entry]);

  return (
    <AppDialog
      open={entry}
      busy={busy}
      onClose={onClose}
      initialFocusRef={closeRef}
      aria-labelledby='preview-title'
      paperSx={{
        width: 'min(52rem, calc(100vw - 2rem))',
        maxWidth: 'none',
        maxHeight: 'calc(100vh - 2rem)',
        m: '1rem',
        overflow: 'hidden',
      }}
    >
      {entry && (
        <Stack className='preview-frame'>
          <Stack direction='row' className='preview-head'>
            <Box className='preview-title-block'>
              {entry.category && <CategoryLabel name={entry.category} />}
              <Typography variant='h2' id='preview-title'>
                {entry.title}
              </Typography>
              <Typography className='detail-date'>
                {t('trashPreview.inTrash')}
                {entry.deletedAt && <> · {t('trashPreview.deleted', { date: formatDate(entry.deletedAt) })}</>}
                {fullEntry?.created && <> · {t('trashPreview.created', { date: formatDate(fullEntry.created) })}</>}
              </Typography>
            </Box>
            <IconAction ref={closeRef} label={t('trashPreview.close')} onClick={onClose} disabled={busy}>
              <X aria-hidden='true' size={20} />
            </IconAction>
          </Stack>

          <Box className='preview-content'>
            <Message>{error}</Message>
            {!fullEntry && !error && <Loading>{t('trashPreview.loading')}</Loading>}
            {fullEntry && (
              <>
                <TagChips tags={fullEntry.tags} />
                {fullEntry.photos.length > 0 && (
                  <List
                    className={
                      fullEntry.photos.length > 1 ? 'preview-photos preview-photos-multiple' : 'preview-photos'
                    }
                  >
                    {fullEntry.photos.map((file, i) => (
                      <ListItem key={file}>
                        <Link href={trashFileUrl(file)} target='_blank' rel='noreferrer' className='preview-photo'>
                          <Box
                            component='img'
                            src={trashFileUrl(file)}
                            alt={t(fullEntry.photos.length > 1 ? 'trashPreview.photoNumbered' : 'trashPreview.photo', {
                              n: i + 1,
                              title: fullEntry.title,
                            })}
                          />
                        </Link>
                      </ListItem>
                    ))}
                  </List>
                )}
                {fullEntry.attachments.length > 0 && (
                  <section className='panel' aria-labelledby='preview-attachments'>
                    <Typography variant='h3' id='preview-attachments'>
                      {t('attachments.label')}
                    </Typography>
                    <AttachmentList attachments={fullEntry.attachments} urlFor={trashFileUrl} />
                  </section>
                )}
                <section className='panel' aria-labelledby='preview-description'>
                  <Typography variant='h3' id='preview-description'>
                    {t('entryForm.description')}
                  </Typography>
                  <Typography className='body-text'>{fullEntry.description || '–'}</Typography>
                </section>
                {fullEntry.ocrText && (
                  <section className='panel' aria-labelledby='preview-text'>
                    <Typography variant='h3' id='preview-text'>
                      {fullEntry.photos.length ? t('entryText.fromPhotos') : t('entryText.more')}
                    </Typography>
                    <MarkdownText text={fullEntry.ocrText} />
                  </section>
                )}
              </>
            )}
          </Box>

          <ButtonRow className='preview-buttons'>
            <Button
              variant='contained'
              startIcon={<ArchiveRestore aria-hidden='true' size={16} />}
              onClick={() => onRestore(entry)}
              disabled={busy}
            >
              {t('trash.restore')}
            </Button>
            <Button
              variant='outlined'
              color='error'
              startIcon={<Trash2 aria-hidden='true' size={16} />}
              onClick={() => onDelete(entry)}
              disabled={busy}
            >
              {t('trashConfirm.confirm')}
            </Button>
          </ButtonRow>
        </Stack>
      )}
    </AppDialog>
  );
};

export default TrashPreview;
