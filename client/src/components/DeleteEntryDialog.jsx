import { Trash2 } from 'lucide-react';
import ConfirmDialog from './ConfirmDialog.jsx';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';

/** Asks before an entry with its photos and PDFs goes to the trash. */
export default function DeleteEntryDialog({ entry, isOpen, busy, onConfirm, onCancel }) {
  const photoCount = entry.photos.length;
  return (
    <ConfirmDialog
      isOpen={isOpen}
      title={`„${entry.title}“ löschen?`}
      Icon={Trash2}
      confirmText="In den Papierkorb verschieben"
      busy={busy}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <Typography>Folgendes wird in den Papierkorb verschoben:</Typography>
      <List className="confirm-list">
        <ListItem>der Eintrag mit Titel, Tags, Beschreibung und Text</ListItem>
        {photoCount > 0 && <ListItem>{photoCount === 1 ? 'das Foto' : `die ${photoCount} Fotos`}</ListItem>}
        {entry.attachments.length > 0 && (
          <ListItem>
            {entry.attachments.length === 1 ? 'der PDF-Anhang' : `die ${entry.attachments.length} PDF-Anhänge`}:{' '}
            {entry.attachments.map((a) => a.name).join(', ')}
          </ListItem>
        )}
      </List>
      <Typography>
        Der Eintrag ist danach nicht mehr in der Suche zu finden. Die Dateien werden aber{' '}
        <strong>nicht endgültig gelöscht</strong>: Sie liegen im Ordner <code>data/trash</code> und lassen sich bei
        Bedarf wiederherstellen.
      </Typography>
    </ConfirmDialog>
  );
}
