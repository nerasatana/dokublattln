import { useTranslation } from 'react-i18next';
import { FileText, FileUp, LoaderCircle, TriangleAlert, X } from 'lucide-react';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import Link from '@mui/material/Link';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import { uploadAttachment, attachmentUrl } from '../api.ts';
import DropZone from './DropZone.tsx';
import type { PdfNote } from '#shared/errors.ts';
import { formatSize } from '../helpers.ts';
import { MAX_ATTACHMENTS, MAX_PDF_BYTES } from '#shared/limits.ts';
import HelpText, { LimitHint } from './HelpText.tsx';
import IconAction from './IconAction.tsx';
import { newKey, useUploadList, type UploadItem } from './useUploadList.ts';
import type { Dispatch, SetStateAction } from 'react';
import type { Attachment, AttachmentRequest } from '#shared/types.ts';

/** A PDF in the form: `file` = saved, `inboxId` = newly uploaded. */
export interface AttachmentItem extends UploadItem {
  name: string;
  file?: string;
  inboxId?: string;
  note?: PdfNote;
}

interface AttachmentsFieldProps {
  attachments: AttachmentItem[];
  setAttachments: Dispatch<SetStateAction<AttachmentItem[]>>;
  locked: boolean;
  hideLegend?: boolean;
}
import i18n from '../i18n.ts';

const pdfFileError = (file: File): string => {
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) return i18n.t('files.notAPdf');
  if (file.size > MAX_PDF_BYTES) return i18n.t('files.tooLarge', { mb: MAX_PDF_BYTES / 1024 / 1024 });
  return '';
};

const AttachmentsField = ({ attachments, setAttachments, locked, hideLegend = false }: AttachmentsFieldProps) => {
  const { t } = useTranslation();
  const { inputRef, full, handleFilesSelected, remove } = useUploadList<AttachmentItem>({
    items: attachments,
    setItems: setAttachments,
    max: MAX_ATTACHMENTS,
    tooMany: t('attachments.tooMany', { max: MAX_ATTACHMENTS }),
    check: pdfFileError,
    upload: async (file) => {
      const { inboxId, name, size, note } = await uploadAttachment(file);
      return { inboxId, name, size, note };
    },
  });

  return (
    <FormControl component='fieldset' className='attachments-field'>
      <FormLabel component='legend' className={hideLegend ? 'sr-only' : undefined}>
        {t('attachments.label')}
      </FormLabel>
      <HelpText id='attachments-help'>
        {t('attachments.help', { max: MAX_ATTACHMENTS, mb: MAX_PDF_BYTES / 1024 / 1024 })}
      </HelpText>

      {attachments.length > 0 && (
        <List className='attachment-list' aria-live='polite'>
          {attachments.map((a) => (
            <ListItem key={a.key} className={a.status === 'error' ? 'attachment attachment-error' : 'attachment'}>
              <Box component='span' className='attachment-icon' aria-hidden='true'>
                {a.status === 'loading' ? (
                  <LoaderCircle className='spinning' size={20} />
                ) : a.status === 'error' ? (
                  <TriangleAlert size={20} />
                ) : (
                  <FileText size={20} />
                )}
              </Box>
              <Box component='span' className='attachment-text'>
                {a.file ? (
                  <Link href={attachmentUrl(a.file)} target='_blank' rel='noreferrer'>
                    {a.name}
                  </Link>
                ) : (
                  <Box component='span' className='attachment-name'>
                    {a.name}
                  </Box>
                )}
                <Box component='span' className='attachment-info'>
                  {a.status === 'loading' && t('attachments.uploading')}
                  {a.status === 'error' && a.error}
                  {!a.status &&
                    [formatSize(a.size), a.note && t(`attachments.pdfNote.${a.note}`)].filter(Boolean).join(' · ')}
                </Box>
              </Box>
              <IconAction
                tone='danger'
                label={t('common.removeNamed', { name: a.name })}
                title={t('common.remove')}
                onClick={() => remove(a.key)}
                disabled={locked || a.status === 'loading'}
              >
                <X aria-hidden='true' size={18} />
              </IconAction>
            </ListItem>
          ))}
        </List>
      )}

      <DropZone
        id='pdf-picker'
        ref={inputRef}
        Icon={FileUp}
        compact
        title={t('attachments.drop')}
        accept='application/pdf,.pdf'
        multiple
        onChange={handleFilesSelected}
        disabled={locked || full}
        aria-describedby='attachments-help'
      />
      {full && <LimitHint max={MAX_ATTACHMENTS} kind='attachments' />}
    </FormControl>
  );
};

export default AttachmentsField;

export const attachmentsForServer = (attachments: AttachmentItem[]): AttachmentRequest[] => {
  return attachments
    .filter((a) => !a.status)
    .map((a) => (a.file ? { file: a.file, name: a.name } : { inboxId: a.inboxId ?? '', name: a.name }));
};

export const attachmentsForForm = (attachments: (Attachment | AttachmentItem)[] = []): AttachmentItem[] => {
  return attachments.map((a) => ({ ...a, key: newKey() }));
};
