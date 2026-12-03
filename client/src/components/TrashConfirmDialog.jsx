import { TriangleAlert } from 'lucide-react';
import ConfirmDialog from './ConfirmDialog.jsx';
import Typography from '@mui/material/Typography';

/**
 * Asks before something is deleted for good. question.kind: 'empty' (whole trash),
 * 'entry' (question.target = entry) or 'file' (question.target = removed photo or PDF).
 */
export default function TrashConfirmDialog({ question, content, busy, onConfirm, onCancel }) {
  return (
    <ConfirmDialog
      isOpen={Boolean(question)}
      title={
        question?.kind === 'empty'
          ? 'Papierkorb leeren?'
          : question?.kind === 'file'
            ? `${question.target.kind === 'photo' ? 'Foto' : 'PDF'} endgültig löschen?`
            : `„${question?.target?.title ?? ''}“ endgültig löschen?`
      }
      Icon={TriangleAlert}
      confirmText={question?.kind === 'empty' ? 'Papierkorb endgültig leeren' : 'Endgültig löschen'}
      busy={busy}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      {question?.kind === 'empty' && content && (
        <Typography>
          Der Papierkorb enthält{' '}
          {[
            content.entries.length > 0 &&
              `${content.entries.length} ${content.entries.length === 1 ? 'Eintrag' : 'Einträge'}`,
            content.orphanFiles.length > 0 &&
              `${content.orphanFiles.length} ${content.orphanFiles.length === 1 ? 'einzelne Datei' : 'einzelne Dateien'}`,
          ]
            .filter(Boolean)
            .join(' und ')}
          . Alles wird samt Fotos und PDF-Anhängen von der Festplatte gelöscht.
        </Typography>
      )}
      {question?.kind === 'entry' && (
        <Typography>
          Der Eintrag wird mit allen Texten
          {question.target.photoCount === 1 && ', dem Foto'}
          {question.target.photoCount > 1 && `, ${question.target.photoCount} Fotos`}
          {question.target.attachmentCount === 1 && ' und dem PDF-Anhang'}
          {question.target.attachmentCount > 1 && ` und ${question.target.attachmentCount} PDF-Anhängen`} von der
          Festplatte gelöscht.
        </Typography>
      )}
      {question?.kind === 'file' && (
        <Typography>Die Datei „{question.target.file}“ wird von der Festplatte gelöscht.</Typography>
      )}
      <Typography className="warning-text">
        <strong>Das kann nicht rückgängig gemacht werden.</strong>
      </Typography>
    </ConfirmDialog>
  );
}
