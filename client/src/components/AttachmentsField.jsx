import { FileText, FileUp, LoaderCircle, TriangleAlert, X } from 'lucide-react';
import { uploadAttachment, attachmentUrl } from '../api.js';
import DropZone from './DropZone.jsx';
import { formatSize } from '../helpers.js';
import { MAX_ATTACHMENTS, MAX_PDF_BYTES } from '../../../shared/limits.js';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import HelpText, { LimitHint } from './HelpText.jsx';
import IconAction from './IconAction.jsx';
import { newKey, useUploadList } from './useUploadList.js';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';

function pdfFileError(file) {
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) return 'Keine PDF-Datei.';
  if (file.size > MAX_PDF_BYTES) return `Zu groß (maximal ${MAX_PDF_BYTES / 1024 / 1024} MB).`;
  return '';
}

export default function AttachmentsField({ attachments, setAttachments, locked, hideLegend = false }) {
  const { inputRef, full, handleFilesSelected, remove } = useUploadList({
    items: attachments,
    setItems: setAttachments,
    max: MAX_ATTACHMENTS,
    tooMany: `Höchstens ${MAX_ATTACHMENTS} PDFs pro Eintrag.`,
    check: pdfFileError,
    upload: async (file) => {
      const { inboxId, name, size, note } = await uploadAttachment(file);
      return { inboxId, name, size, note };
    },
  });

  return (
    <FormControl component="fieldset" className="attachments-field">
      <FormLabel component="legend" className={hideLegend ? 'sr-only' : undefined}>
        PDF-Anhänge
      </FormLabel>
      <HelpText id="attachments-help">
        Z. B. Bedienungsanleitung oder Prüfbericht. Bis zu {MAX_ATTACHMENTS} PDFs, je max. {MAX_PDF_BYTES / 1024 / 1024}{' '}
        MB. Der Text in den PDFs wird durchsuchbar.
      </HelpText>

      {attachments.length > 0 && (
        <List className="attachment-list" aria-live="polite">
          {attachments.map((a) => (
            <ListItem key={a.key} className={a.status === 'error' ? 'attachment attachment-error' : 'attachment'}>
              <Box component="span" className="attachment-icon" aria-hidden="true">
                {a.status === 'loading' ? (
                  <LoaderCircle className="spinning" size={20} />
                ) : a.status === 'error' ? (
                  <TriangleAlert size={20} />
                ) : (
                  <FileText size={20} />
                )}
              </Box>
              <Box component="span" className="attachment-text">
                {a.file ? (
                  <Link href={attachmentUrl(a.file)} target="_blank" rel="noreferrer">
                    {a.name}
                  </Link>
                ) : (
                  <Box component="span" className="attachment-name">
                    {a.name}
                  </Box>
                )}
                <Box component="span" className="attachment-info">
                  {a.status === 'loading' && 'Wird hochgeladen und gelesen …'}
                  {a.status === 'error' && a.error}
                  {!a.status && [formatSize(a.size), a.note].filter(Boolean).join(' · ')}
                </Box>
              </Box>
              <IconAction
                tone="danger"
                label={`„${a.name}“ entfernen`}
                title="Entfernen"
                onClick={() => remove(a.key)}
                disabled={locked || a.status === 'loading'}
              >
                <X aria-hidden="true" size={18} />
              </IconAction>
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
        disabled={locked || full}
        aria-describedby="attachments-help"
      />
      {full && <LimitHint max={MAX_ATTACHMENTS} what="PDFs" />}
    </FormControl>
  );
}

export function attachmentsForServer(attachments) {
  return attachments
    .filter((a) => !a.status)
    .map((a) => (a.file ? { file: a.file, name: a.name } : { inboxId: a.inboxId, name: a.name }));
}

export function attachmentsForForm(attachments = []) {
  return attachments.map((a) => ({ ...a, key: newKey() }));
}
