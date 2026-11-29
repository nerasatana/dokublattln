import { Download, ExternalLink, FileText } from 'lucide-react';
import { attachmentUrl } from '../api.js';
import Highlighted from './Highlighted.jsx';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import SecondaryButton from './SecondaryButton.jsx';

/** urlFor – URL of a file (default: regular attachments; a different one in the trash) */
export default function AttachmentList({ attachments, terms, urlFor = attachmentUrl }) {
  return (
    <List className="attachment-list">
      {attachments.map((a) => (
        <ListItem key={a.file} className="attachment">
          <span className="attachment-icon" aria-hidden="true">
            <FileText size={20} />
          </span>
          <span className="attachment-text">
            <span className="attachment-name">
              <Highlighted text={a.name} terms={terms} />
            </span>
          </span>
          <span className="attachment-actions">
            <SecondaryButton
              size="small"
              href={urlFor(a.file)}
              target="_blank"
              rel="noreferrer"
              startIcon={<ExternalLink aria-hidden="true" size={16} />}
            >
              Öffnen<span className="sr-only"> {a.name} (neuer Tab)</span>
            </SecondaryButton>
            {/* download attribute: the browser saves the file under its original name */}
            <SecondaryButton
              size="small"
              href={urlFor(a.file)}
              download={a.name}
              startIcon={<Download aria-hidden="true" size={16} />}
            >
              Herunterladen<span className="sr-only"> {a.name}</span>
            </SecondaryButton>
          </span>
        </ListItem>
      ))}
    </List>
  );
}
