import { useTranslation } from 'react-i18next';
import { FileText, FileUp, TriangleAlert, X } from 'lucide-react';
import Link from '@mui/material/Link';
import { uploadAttachment, attachmentUrl } from '../api.ts';
import DropZone from './DropZone.tsx';
import type { PdfNote } from '#shared/errors.ts';
import { formatSize } from '../helpers.ts';
import { MAX_ATTACHMENTS, MAX_PDF_BYTES } from '#shared/limits.ts';
import HelpText, { LimitHint } from './HelpText.tsx';
import IconAction from './IconAction.tsx';
import StyledSpinner from './shared/StyledSpinner.tsx';
import { StyledFieldset, StyledHiddenLegend, StyledLegend } from './shared/StyledFieldset.tsx';
import {
  StyledAttachment,
  StyledAttachmentIcon,
  StyledAttachmentInfo,
  StyledAttachmentList,
  StyledAttachmentText,
} from './shared/StyledAttachment.tsx';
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

  const Legend = hideLegend ? StyledHiddenLegend : StyledLegend;

  return (
    <StyledFieldset component='fieldset'>
      <Legend component='legend'>{t('attachments.label')}</Legend>
      <HelpText id='attachments-help'>
        {t('attachments.help', { max: MAX_ATTACHMENTS, mb: MAX_PDF_BYTES / 1024 / 1024 })}
      </HelpText>

      {attachments.length > 0 && (
        <StyledAttachmentList aria-live='polite'>
          {attachments.map((a) => (
            <StyledAttachment key={a.key} failed={a.status === 'error'}>
              <StyledAttachmentIcon aria-hidden='true'>
                {a.status === 'loading' ? (
                  <StyledSpinner size={20} />
                ) : a.status === 'error' ? (
                  <TriangleAlert size={20} />
                ) : (
                  <FileText size={20} />
                )}
              </StyledAttachmentIcon>
              <StyledAttachmentText>
                {a.file ? (
                  <Link href={attachmentUrl(a.file)} target='_blank' rel='noreferrer'>
                    {a.name}
                  </Link>
                ) : (
                  a.name
                )}
                <StyledAttachmentInfo failed={a.status === 'error'}>
                  {a.status === 'loading' && t('attachments.uploading')}
                  {a.status === 'error' && a.error}
                  {!a.status &&
                    [formatSize(a.size), a.note && t(`attachments.pdfNote.${a.note}`)].filter(Boolean).join(' · ')}
                </StyledAttachmentInfo>
              </StyledAttachmentText>
              <IconAction
                tone='danger'
                label={t('common.removeNamed', { name: a.name })}
                title={t('common.remove')}
                onClick={() => remove(a.key)}
                disabled={locked || a.status === 'loading'}
              >
                <X aria-hidden='true' size={18} />
              </IconAction>
            </StyledAttachment>
          ))}
        </StyledAttachmentList>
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
    </StyledFieldset>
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
