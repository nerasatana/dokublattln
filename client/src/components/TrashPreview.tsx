import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArchiveRestore, Trash2, X } from 'lucide-react';
import Button from '@mui/material/Button';
import DialogActions from '@mui/material/DialogActions';
import Link from '@mui/material/Link';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import { trashFileUrl, loadTrashEntry } from '../api.ts';
import { errorMessage, formatDate } from '../helpers.ts';
import { CategoryLabel } from '../categoryStyle.tsx';
import AttachmentList from './AttachmentList.tsx';
import MarkdownText from './MarkdownText.tsx';
import Loading from './Loading.tsx';
import Message from './Message.tsx';
import AppDialog from './AppDialog.tsx';
import TagChips from './TagChips.tsx';
import IconAction from './IconAction.tsx';
import type { Entry, TrashEntrySummary } from '#shared/types.ts';
import { StyledPageTitleBlock } from './shared/StyledPageHead.tsx';
import { StyledBodyText, StyledPanel } from './shared/StyledPanel.tsx';
import {
  StyledPreviewContent,
  StyledPreviewPhoto,
  StyledPreviewPhotos,
  StyledPreviewTitle,
} from './StyledTrashPreview.tsx';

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
      maxWidth='md'
      fullWidth
      scroll='paper'
    >
      {entry && (
        <>
          <StyledPreviewTitle component='div'>
            <StyledPageTitleBlock>
              {entry.category && <CategoryLabel name={entry.category} />}
              <Typography variant='h2' id='preview-title'>
                {entry.title}
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                {t('trashPreview.inTrash')}
                {entry.deletedAt && <> · {t('trashPreview.deleted', { date: formatDate(entry.deletedAt) })}</>}
                {fullEntry?.created && <> · {t('trashPreview.created', { date: formatDate(fullEntry.created) })}</>}
              </Typography>
            </StyledPageTitleBlock>
            <IconAction ref={closeRef} label={t('trashPreview.close')} onClick={onClose} disabled={busy}>
              <X aria-hidden='true' size={20} />
            </IconAction>
          </StyledPreviewTitle>

          <StyledPreviewContent dividers>
            <Message>{error}</Message>
            {!fullEntry && !error && <Loading>{t('trashPreview.loading')}</Loading>}
            {fullEntry && (
              <>
                <TagChips tags={fullEntry.tags} />
                {fullEntry.photos.length > 0 && (
                  <StyledPreviewPhotos>
                    {fullEntry.photos.map((file, i) => (
                      <ListItem key={file}>
                        <Link href={trashFileUrl(file)} target='_blank' rel='noreferrer'>
                          <StyledPreviewPhoto
                            small={fullEntry.photos.length > 1}
                            src={trashFileUrl(file)}
                            alt={t(fullEntry.photos.length > 1 ? 'trashPreview.photoNumbered' : 'trashPreview.photo', {
                              n: i + 1,
                              title: fullEntry.title,
                            })}
                          />
                        </Link>
                      </ListItem>
                    ))}
                  </StyledPreviewPhotos>
                )}
                {fullEntry.attachments.length > 0 && (
                  <StyledPanel component='section' variant='outlined' aria-labelledby='preview-attachments'>
                    <Typography variant='subtitle1' component='h3' id='preview-attachments'>
                      {t('attachments.label')}
                    </Typography>
                    <AttachmentList attachments={fullEntry.attachments} urlFor={trashFileUrl} />
                  </StyledPanel>
                )}
                <StyledPanel component='section' variant='outlined' aria-labelledby='preview-description'>
                  <Typography variant='subtitle1' component='h3' id='preview-description'>
                    {t('entryForm.description')}
                  </Typography>
                  <StyledBodyText>{fullEntry.description || '–'}</StyledBodyText>
                </StyledPanel>
                {fullEntry.ocrText && (
                  <StyledPanel component='section' variant='outlined' aria-labelledby='preview-text'>
                    <Typography variant='subtitle1' component='h3' id='preview-text'>
                      {fullEntry.photos.length ? t('entryText.fromPhotos') : t('entryText.more')}
                    </Typography>
                    <MarkdownText text={fullEntry.ocrText} />
                  </StyledPanel>
                )}
              </>
            )}
          </StyledPreviewContent>

          <DialogActions>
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
          </DialogActions>
        </>
      )}
    </AppDialog>
  );
};

export default TrashPreview;
