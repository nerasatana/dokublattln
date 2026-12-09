import { Download, ExternalLink, FileText } from 'lucide-react';
import { attachmentUrl } from '../api.js';
import Highlighted from './Highlighted.jsx';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import SecondaryButton from './SecondaryButton.jsx';
import Box from '@mui/material/Box';

export default function AttachmentList({ attachments, terms, urlFor = attachmentUrl }) {
  return (
    <List className="attachment-list">
      {attachments.map((a) => (
        <ListItem key={a.file} className="attachment">
          <Box component="span" className="attachment-icon" aria-hidden="true">
            <FileText size={20} />
          </Box>
          <Box component="span" className="attachment-text">
            <Box component="span" className="attachment-name">
              <Highlighted text={a.name} terms={terms} />
            </Box>
          </Box>
          <Box component="span" className="attachment-actions">
            <SecondaryButton
              size="small"
              href={urlFor(a.file)}
              target="_blank"
              rel="noreferrer"
              startIcon={<ExternalLink aria-hidden="true" size={16} />}
            >
              Öffnen
              <Box component="span" className="sr-only">
                {' '}
                {a.name} (neuer Tab)
              </Box>
            </SecondaryButton>
            <SecondaryButton
              size="small"
              href={urlFor(a.file)}
              download={a.name}
              startIcon={<Download aria-hidden="true" size={16} />}
            >
              Herunterladen
              <Box component="span" className="sr-only">
                {' '}
                {a.name}
              </Box>
            </SecondaryButton>
          </Box>
        </ListItem>
      ))}
    </List>
  );
}
