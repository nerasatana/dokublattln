import { useEffect, useRef, useState } from 'react';
import { ArchiveRestore, Trash2, X } from 'lucide-react';
import { trashFileUrl, loadTrashEntry } from '../api.js';
import { formatDate } from '../helpers.js';
import { sortAlphabetically } from '../../../shared/categories.js';
import { CategoryLabel } from '../categoryStyle.jsx';
import AttachmentList from './AttachmentList.jsx';
import MarkdownText from './MarkdownText.jsx';
import Loading from './Loading.jsx';
import Message from './Message.jsx';

/** Quick read-only view of a deleted entry. entry = summary from the list, or null (= closed). */
export default function TrashPreview({ entry, onClose, onRestore, onDelete, busy }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const [fullEntry, setFullEntry] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (entry && !dialog.open) {
      dialog.showModal();
      closeRef.current?.focus();
    } else if (!entry && dialog.open) {
      dialog.close();
    }
  }, [entry]);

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
    <dialog
      ref={dialogRef}
      className="confirm-dialog preview-dialog"
      aria-labelledby="preview-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !busy) onClose();
      }}
    >
      {entry && (
        <div className="preview-frame">
          <div className="preview-head">
            <div className="preview-title-block">
              {entry.category && <CategoryLabel name={entry.category} />}
              <h2 id="preview-title">{entry.title}</h2>
              <p className="detail-date">
                Im Papierkorb
                {entry.deletedAt && <> · gelöscht {formatDate(entry.deletedAt)}</>}
                {fullEntry?.created && <> · erstellt {formatDate(fullEntry.created)}</>}
              </p>
            </div>
            <button
              ref={closeRef}
              type="button"
              className="icon-button"
              onClick={onClose}
              disabled={busy}
              aria-label="Vorschau schließen"
            >
              <X aria-hidden="true" size={20} />
            </button>
          </div>

          <div className="preview-content">
            <Message>{error}</Message>
            {!fullEntry && !error && <Loading>Eintrag wird geladen …</Loading>}
            {fullEntry && (
              <>
                {fullEntry.tags.length > 0 && (
                  <ul className="card-tags" aria-label="Tags">
                    {sortAlphabetically(fullEntry.tags).map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                )}
                {fullEntry.photos.length > 0 && (
                  <ul className={fullEntry.photos.length > 1 ? 'preview-photos preview-photos-multiple' : 'preview-photos'}>
                    {fullEntry.photos.map((file, i) => (
                      <li key={file}>
                        <a href={trashFileUrl(file)} target="_blank" rel="noreferrer" className="preview-photo">
                          <img
                            src={trashFileUrl(file)}
                            alt={`Foto ${fullEntry.photos.length > 1 ? `${i + 1} ` : ''}zu „${fullEntry.title}“ (in neuem Tab öffnen)`}
                          />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
                {fullEntry.attachments.length > 0 && (
                  <section className="panel" aria-labelledby="preview-attachments">
                    <h3 id="preview-attachments">PDF-Anhänge</h3>
                    <AttachmentList attachments={fullEntry.attachments} urlFor={trashFileUrl} />
                  </section>
                )}
                <section className="panel" aria-labelledby="preview-description">
                  <h3 id="preview-description">Beschreibung</h3>
                  <p className="body-text">{fullEntry.description || '–'}</p>
                </section>
                {fullEntry.ocrText && (
                  <section className="panel" aria-labelledby="preview-text">
                    <h3 id="preview-text">{fullEntry.photos.length ? 'Text von den Fotos' : 'Weitere Inhalte'}</h3>
                    <MarkdownText text={fullEntry.ocrText} />
                  </section>
                )}
              </>
            )}
          </div>

          <div className="button-row preview-buttons">
            <button type="button" className="btn" onClick={() => onRestore(entry)} disabled={busy}>
              <ArchiveRestore aria-hidden="true" size={16} />
              Wiederherstellen
            </button>
            <button type="button" className="btn btn-danger" onClick={() => onDelete(entry)} disabled={busy}>
              <Trash2 aria-hidden="true" size={16} />
              Endgültig löschen
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
