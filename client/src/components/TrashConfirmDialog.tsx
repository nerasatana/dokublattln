import { useTranslation } from 'react-i18next';
import { TriangleAlert } from 'lucide-react';
import Typography from '@mui/material/Typography';
import ConfirmDialog from './ConfirmDialog.tsx';
import type { OrphanFile, TrashContents, TrashEntrySummary } from '#shared/types.ts';

export type TrashQuestion =
  { kind: 'empty' } | { kind: 'entry'; target: TrashEntrySummary } | { kind: 'file'; target: OrphanFile };

/**
 * Asks before something is deleted for good. question.kind: 'empty' (whole trash),
 * 'entry' (question.target = entry) or 'file' (question.target = removed photo or PDF).
 */
interface TrashConfirmDialogProps {
  question: TrashQuestion | null;
  content?: TrashContents | null;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const TrashConfirmDialog = ({ question, content, busy, onConfirm, onCancel }: TrashConfirmDialogProps) => {
  const { t } = useTranslation();
  return (
    <ConfirmDialog
      isOpen={Boolean(question)}
      title={
        question?.kind === 'empty'
          ? t('trashConfirm.emptyTitle')
          : question?.kind === 'file'
            ? t(question.target.kind === 'photo' ? 'trashConfirm.photoTitle' : 'trashConfirm.pdfTitle')
            : t('trashConfirm.entryTitle', { title: question?.target.title ?? '' })
      }
      Icon={TriangleAlert}
      confirmText={question?.kind === 'empty' ? t('trashConfirm.emptyConfirm') : t('trashConfirm.confirm')}
      busy={busy}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      {question?.kind === 'empty' && content && (
        <Typography>
          {t('trashConfirm.emptyText', {
            parts: [
              content.entries.length > 0 && t('trashConfirm.entries', { count: content.entries.length }),
              content.orphanFiles.length > 0 && t('trashConfirm.files', { count: content.orphanFiles.length }),
            ]
              .filter(Boolean)
              .join(t('trashConfirm.and')),
          })}
        </Typography>
      )}
      {question?.kind === 'entry' && (
        <Typography>
          {t('trashConfirm.entryText', {
            photos:
              question.target.photoCount > 0
                ? t('trashConfirm.entryPhotos', { count: question.target.photoCount })
                : '',
            pdfs:
              question.target.attachmentCount > 0
                ? t('trashConfirm.entryPdfs', { count: question.target.attachmentCount })
                : '',
          })}
        </Typography>
      )}
      {question?.kind === 'file' && (
        <Typography>{t('trashConfirm.fileText', { file: question.target.file })}</Typography>
      )}
      <Typography className='warning-text'>
        <strong>{t('trashConfirm.irreversible')}</strong>
      </Typography>
    </ConfirmDialog>
  );
};

export default TrashConfirmDialog;
