import { useTranslation } from 'react-i18next';
import { TriangleAlert } from 'lucide-react';
import Typography from '@mui/material/Typography';
import ConfirmDialog from './ConfirmDialog.jsx';

/**
 * Asks before something is deleted for good. question.kind: 'empty' (whole trash),
 * 'entry' (question.target = entry) or 'file' (question.target = removed photo or PDF).
 */
export default function TrashConfirmDialog({ question, content, busy, onConfirm, onCancel }) {
  const { t } = useTranslation();
  const target = question?.target;
  return (
    <ConfirmDialog
      isOpen={Boolean(question)}
      title={
        question?.kind === 'empty'
          ? t('trashConfirm.emptyTitle')
          : question?.kind === 'file'
            ? t(target.kind === 'photo' ? 'trashConfirm.photoTitle' : 'trashConfirm.pdfTitle')
            : t('trashConfirm.entryTitle', { title: target?.title ?? '' })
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
            photos: target.photoCount > 0 ? t('trashConfirm.entryPhotos', { count: target.photoCount }) : '',
            pdfs: target.attachmentCount > 0 ? t('trashConfirm.entryPdfs', { count: target.attachmentCount }) : '',
          })}
        </Typography>
      )}
      {question?.kind === 'file' && <Typography>{t('trashConfirm.fileText', { file: target.file })}</Typography>}
      <Typography className="warning-text">
        <strong>{t('trashConfirm.irreversible')}</strong>
      </Typography>
    </ConfirmDialog>
  );
}
