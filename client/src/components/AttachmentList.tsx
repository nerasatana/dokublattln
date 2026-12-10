import { useTranslation } from 'react-i18next';
import { Download, ExternalLink, FileText } from 'lucide-react';
import Button from '@mui/material/Button';
import { attachmentUrl } from '../api.ts';
import Highlighted from './Highlighted.tsx';
import StyledVisuallyHidden from './shared/StyledVisuallyHidden.tsx';
import {
  StyledAttachment,
  StyledAttachmentActions,
  StyledAttachmentIcon,
  StyledAttachmentList,
  StyledAttachmentText,
} from './shared/StyledAttachment.tsx';
import type { Attachment } from '#shared/types.ts';

interface AttachmentListProps {
  attachments: Attachment[];
  terms?: string[];
  urlFor?: (file: string) => string;
}

const AttachmentList = ({ attachments, terms, urlFor = attachmentUrl }: AttachmentListProps) => {
  const { t } = useTranslation();
  return (
    <StyledAttachmentList>
      {attachments.map((a) => (
        <StyledAttachment key={a.file}>
          <StyledAttachmentIcon aria-hidden='true'>
            <FileText size={20} />
          </StyledAttachmentIcon>
          <StyledAttachmentText>
            <Highlighted text={a.name} terms={terms} />
          </StyledAttachmentText>
          <StyledAttachmentActions>
            <Button
              variant='outlined'
              color='inherit'
              size='small'
              href={urlFor(a.file)}
              target='_blank'
              rel='noreferrer'
              startIcon={<ExternalLink aria-hidden='true' size={16} />}
            >
              {t('common.open')}
              <StyledVisuallyHidden component='span'>
                {' '}
                {t('attachments.openHidden', { name: a.name })}
              </StyledVisuallyHidden>
            </Button>
            <Button
              variant='outlined'
              color='inherit'
              size='small'
              href={urlFor(a.file)}
              download={a.name}
              startIcon={<Download aria-hidden='true' size={16} />}
            >
              {t('common.download')}
              <StyledVisuallyHidden component='span'> {a.name}</StyledVisuallyHidden>
            </Button>
          </StyledAttachmentActions>
        </StyledAttachment>
      ))}
    </StyledAttachmentList>
  );
};

export default AttachmentList;
