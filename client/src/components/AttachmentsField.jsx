import { useRef } from 'react';
import { FileText, FileUp, LoaderCircle, TriangleAlert, X } from 'lucide-react';
import { uploadAttachment, attachmentUrl } from '../api.js';
import DropZone from './DropZone.jsx';
import { formatSize } from '../helpers.js';
import { MAX_ATTACHMENTS, MAX_PDF_BYTES } from '../../../shared/limits.js';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';

let nextKey = 1;

// Items: { file } = saved, { inboxId } = newly uploaded, status 'loading' | 'error'.
// setAttachments takes an updater function so parallel uploads don't overwrite each other.
export default function AttachmentsField({ attachments, setAttachments, locked, hideLegend = false }) {
  const inputRef = useRef(null);
  const valid = attachments.filter((a) => a.status !== 'error');
  const fullEntry = valid.length >= MAX_ATTACHMENTS;

  const updateItem = (key, changes) =>
    setAttachments((prev) => prev.map((a) => (a.key === key ? { ...a, ...changes } : a)));

  async function upload(file, key) {
    try {
      const response = await uploadAttachment(file);
      updateItem(key, {
        status: undefined,
        inboxId: response.inboxId,
        name: response.name,
        size: response.size,
        note: response.note,
      });
    } catch (err) {
      updateItem(key, { status: 'error', error: err.message });
    }
  }

  function handleFilesSelected(event) {
    const fileList = [...(event.target.files ?? [])];
    event.target.value = ''; // allow picking the same file again
    let remaining = MAX_ATTACHMENTS - valid.length;

    const added = fileList.map((file) => {
      const entry = { key: nextKey++, name: file.name, size: file.size };
      if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
        return { ...entry, status: 'error', error: 'Keine PDF-Datei.' };
      }
      if (file.size > MAX_PDF_BYTES) {
        return { ...entry, status: 'error', error: `Zu groß (maximal ${MAX_PDF_BYTES / 1024 / 1024} MB).` };
      }
      if (remaining <= 0) {
        return { ...entry, status: 'error', error: `Höchstens ${MAX_ATTACHMENTS} PDFs pro Eintrag.` };
      }
      remaining--;
      return { ...entry, status: 'loading', file };
    });

    setAttachments((prev) => [...prev, ...added.map(({ file, ...rest }) => rest)]);
    for (const n of added) if (n.status === 'loading') upload(n.file, n.key);
  }

  function remove(key) {
    setAttachments((prev) => prev.filter((a) => a.key !== key));
    inputRef.current?.focus(); // don't lose focus into nowhere
  }

  return (
    <fieldset className="attachments-field">
      {/* hideLegend: the surrounding form section shows the title; screen readers still get it */}
      <legend className={hideLegend ? 'sr-only' : undefined}>PDF-Anhänge</legend>
      <Typography id="attachments-help" className="field-help">
        Z. B. Bedienungsanleitung oder Prüfbericht. Bis zu {MAX_ATTACHMENTS} PDFs, je max. {MAX_PDF_BYTES / 1024 / 1024}{' '}
        MB. Der Text in den PDFs wird durchsuchbar.
      </Typography>

      {attachments.length > 0 && (
        <List className="attachment-list" aria-live="polite">
          {attachments.map((a) => (
            <ListItem key={a.key} className={a.status === 'error' ? 'attachment attachment-error' : 'attachment'}>
              <span className="attachment-icon" aria-hidden="true">
                {a.status === 'loading' ? (
                  <LoaderCircle className="spinning" size={20} />
                ) : a.status === 'error' ? (
                  <TriangleAlert size={20} />
                ) : (
                  <FileText size={20} />
                )}
              </span>
              <span className="attachment-text">
                {a.file ? (
                  <a href={attachmentUrl(a.file)} target="_blank" rel="noreferrer">
                    {a.name}
                  </a>
                ) : (
                  <span className="attachment-name">{a.name}</span>
                )}
                <span className="attachment-info">
                  {a.status === 'loading' && 'Wird hochgeladen und gelesen …'}
                  {a.status === 'error' && a.error}
                  {!a.status && [formatSize(a.size), a.note].filter(Boolean).join(' · ')}
                </span>
              </span>
              <button
                type="button"
                className="icon-button"
                onClick={() => remove(a.key)}
                disabled={locked || a.status === 'loading'}
                aria-label={`„${a.name}“ entfernen`}
                title="Entfernen"
              >
                <X aria-hidden="true" size={18} />
              </button>
            </ListItem>
          ))}
        </List>
      )}

      <DropZone
        id="pdf-picker"
        ref={inputRef}
        Icon={FileUp}
        compact
        title="PDF hinzufügen oder hierher ziehen"
        accept="application/pdf,.pdf"
        multiple
        onChange={handleFilesSelected}
        disabled={locked || fullEntry}
        aria-describedby="attachments-help"
      />
      {fullEntry && <Typography className="field-help">Die Höchstzahl von {MAX_ATTACHMENTS} PDFs ist erreicht.</Typography>}
    </fieldset>
  );
}

export function attachmentsForServer(attachments) {
  return attachments
    .filter((a) => !a.status)
    .map((a) => (a.file ? { file: a.file, name: a.name } : { inboxId: a.inboxId, name: a.name }));
}

export function attachmentsForForm(attachments = []) {
  return attachments.map((a) => ({ ...a, key: nextKey++ }));
}
