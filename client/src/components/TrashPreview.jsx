import { useEffect, useRef, useState } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import { ArchiveRestore, Trash2, X } from 'lucide-react';
import { trashFileUrl, loadTrashEntry } from '../api.js';
import { formatDate } from '../helpers.js';
import { sortAlphabetically } from '../../../shared/categories.js';
import { CategoryLabel } from '../categoryStyle.jsx';
import AttachmentList from './AttachmentList.jsx';
import MarkdownText from './MarkdownText.jsx';
import Loading from './Loading.jsx';
import Message from './Message.jsx';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

/** Quick read-only view of a deleted entry. entry = summary from the list, or null (= closed). */
export default function TrashPreview({ entry, onClose, onRestore, onDelete, busy }) {
  const closeRef = useRef(null);
  const [fullEntry, setFullEntry] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!entry) return;
    let cancelled = false;
    setFullEntry(null);
    setError('');
    loadTrashEntry(entry.id)
      .then((e) => !cancelled && setFullEntry(e))
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [entry]);

  return (
    <Dialog
      open={Boolean(entry)}
      onClose={() => {
        if (!busy) onClose();
      }}
      aria-labelledby="preview-title"
      disableAutoFocus
      slotProps={{
        transition: { onEntered: () => closeRef.current?.focus() },
        // Same size as before; only the content scrolls, not the whole dialog
        paper: { sx: { width: 'min(52rem, calc(100vw - 2rem))', maxWidth: 'none', maxHeight: 'calc(100vh - 2rem)', m: '1rem', overflow: 'hidden' } },
      }}
    >
      {entry && (
        <Stack className="preview-frame">
          <Stack direction="row" className="preview-head">
            <Box className="preview-title-block">
              {entry.category && <CategoryLabel name={entry.category} />}
              <Typography variant="h2" id="preview-title">{entry.title}</Typography>
              <Typography variant="body1" className="detail-date">
                Im Papierkorb
                {entry.deletedAt && <> · gelöscht {formatDate(entry.deletedAt)}</>}
                {fullEntry?.created && <> · erstellt {formatDate(fullEntry.created)}</>}
              </Typography>
            </Box>
            <IconButton ref={closeRef} onClick={onClose} disabled={busy} aria-label="Vorschau schließen">
              <X aria-hidden="true" size={20} />
            </IconButton>
          </Stack>

          <Box className="preview-content">
            <Message>{error}</Message>
            {!fullEntry && !error && <Loading>Eintrag wird geladen …</Loading>}
            {fullEntry && (
              <>
                {fullEntry.tags.length > 0 && (
                  <List className="card-tags" aria-label="Tags">
                    {sortAlphabetically(fullEntry.tags).map((t) => (
                      <ListItem key={t}>{t}</ListItem>
                    ))}
                  </List>
                )}
                {fullEntry.photos.length > 0 && (
                  <List className={fullEntry.photos.length > 1 ? 'preview-photos preview-photos-multiple' : 'preview-photos'}>
                    {fullEntry.photos.map((file, i) => (
                      <ListItem key={file}>
                        <a href={trashFileUrl(file)} target="_blank" rel="noreferrer" className="preview-photo">
                          <img
                            src={trashFileUrl(file)}
                            alt={`Foto ${fullEntry.photos.length > 1 ? `${i + 1} ` : ''}zu „${fullEntry.title}“ (in neuem Tab öffnen)`}
                          />
                        </a>
                      </ListItem>
                    ))}
                  </List>
                )}
                {fullEntry.attachments.length > 0 && (
                  <section className="panel" aria-labelledby="preview-attachments">
                    <Typography variant="h3" id="preview-attachments">PDF-Anhänge</Typography>
                    <AttachmentList attachments={fullEntry.attachments} urlFor={trashFileUrl} />
                  </section>
                )}
                <section className="panel" aria-labelledby="preview-description">
                  <Typography variant="h3" id="preview-description">Beschreibung</Typography>
                  <Typography variant="body1" className="body-text">{fullEntry.description || '–'}</Typography>
                </section>
                {fullEntry.ocrText && (
                  <section className="panel" aria-labelledby="preview-text">
                    <Typography variant="h3" id="preview-text">{fullEntry.photos.length ? 'Text von den Fotos' : 'Weitere Inhalte'}</Typography>
                    <MarkdownText text={fullEntry.ocrText} />
                  </section>
                )}
              </>
            )}
          </Box>

          <Stack direction="row" className="button-row preview-buttons">
            <Button
              variant="contained"
              startIcon={<ArchiveRestore aria-hidden="true" size={16} />}
              onClick={() => onRestore(entry)}
              disabled={busy}
            >
              Wiederherstellen
            </Button>
            <Button
              variant="outlined"
              color="error"
              startIcon={<Trash2 aria-hidden="true" size={16} />}
              onClick={() => onDelete(entry)}
              disabled={busy}
            >
              Endgültig löschen
            </Button>
          </Stack>
        </Stack>
      )}
    </Dialog>
  );
}
