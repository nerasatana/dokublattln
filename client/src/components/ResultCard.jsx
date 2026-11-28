import { Link } from 'react-router-dom';
import { FileText, Flag, Images, Paperclip } from 'lucide-react';
import { photoUrl } from '../api.js';
import { CategoryLabel, categoryStyle } from '../categoryStyle.jsx';
import { sortAlphabetically } from '../../../shared/categories.js';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

/** entry.snippet is HTML escaped by the server with only <mark> tags – so dangerouslySetInnerHTML is safe. */
export default function ResultCard({ entry, searchText = '', activeTags = [], linkState }) {
  const active = new Set(activeTags.map((t) => t.toLocaleLowerCase('de')));
  const target = searchText ? `/entry/${entry.id}?q=${encodeURIComponent(searchText)}` : `/entry/${entry.id}`;
  const { Icon, tone } = categoryStyle(entry.category);

  return (
    <ListItem className="card">
      <Link to={target} state={linkState} className="card-link">
        <Box className="card-image">
          {/* alt="" because the title is right next to it – otherwise everything would be read twice */}
          {entry.photo ? (
            <img src={photoUrl(entry.photo)} alt="" loading="lazy" decoding="async" />
          ) : (
            <span className={`card-no-photo ${tone}`} aria-hidden="true">
              {entry.attachmentCount > 0 ? (
                <FileText size={40} strokeWidth={1.5} />
              ) : (
                <Icon size={40} strokeWidth={1.5} />
              )}
            </span>
          )}
          {entry.needsReview && (
            <span className="review-badge">
              <Flag aria-hidden="true" size={14} strokeWidth={2.5} />
              Zu kontrollieren
            </span>
          )}
        </Box>
        <Box className="card-text">
          <Stack direction="row" className="card-head">
            <CategoryLabel name={entry.category} />
            <span className="card-counts">
              {entry.photoCount > 1 && (
                <span className="card-pdfs">
                  <Images aria-hidden="true" size={14} />
                  {entry.photoCount} Fotos
                </span>
              )}
              {entry.attachmentCount > 0 && (
                <span className="card-pdfs">
                  <Paperclip aria-hidden="true" size={14} />
                  {entry.attachmentCount} {entry.attachmentCount === 1 ? 'PDF' : 'PDFs'}
                </span>
              )}
            </span>
          </Stack>
          <Typography variant="h3" className="card-title">{entry.title}</Typography>
          {entry.fromPdf && (
            <Typography variant="body1" className="card-source">
              <FileText aria-hidden="true" size={14} />
              <span>Gefunden in: {entry.fromPdf}</span>
            </Typography>
          )}
          {entry.snippet && (
            <Typography variant="body1" className="card-snippet" dangerouslySetInnerHTML={{ __html: entry.snippet }} />
          )}
          {entry.tags.length > 0 && (
            <List className="card-tags" aria-label="Tags">
              {sortAlphabetically(entry.tags).map((t) => (
                <ListItem key={t} className={active.has(t.toLocaleLowerCase('de')) ? 'active' : undefined}>
                  {t}
                </ListItem>
              ))}
            </List>
          )}
        </Box>
      </Link>
    </ListItem>
  );
}
