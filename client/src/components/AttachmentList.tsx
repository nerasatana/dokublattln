import { useTranslation } from 'react-i18next';
import { Download, ExternalLink, FileText } from 'lucide-react';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Button from '@mui/material/Button';
import { attachmentUrl } from '../api.ts';
import Highlighted from './Highlighted.tsx';
import type { Attachment } from '#shared/types.ts';

interface AttachmentListProps {
  attachments: Attachment[];
  terms?: string[];
  urlFor?: (file: string) => string;
}

const AttachmentList = ({ attachments, terms, urlFor = attachmentUrl }: AttachmentListProps) => {
  const { t } = useTranslation();
  return (
    <List className='attachment-list'>
      {attachments.map((a) => (
        <ListItem key={a.file} className='attachment'>
          <Box component='span' className='attachment-icon' aria-hidden='true'>
            <FileText size={20} />
          </Box>
          <Box component='span' className='attachment-text'>
            <Box component='span' className='attachment-name'>
              <Highlighted text={a.name} terms={terms} />
            </Box>
          </Box>
          <Box component='span' className='attachment-actions'>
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
              <Box component='span' className='sr-only'>
                {' '}
                {t('attachments.openHidden', { name: a.name })}
              </Box>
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
              <Box component='span' className='sr-only'>
                {' '}
                {a.name}
              </Box>
            </Button>
          </Box>
        </ListItem>
      ))}
    </List>
  );
};

export default AttachmentList;
