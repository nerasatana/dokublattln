import { Link } from 'react-router-dom';
import { formatDate } from '../helpers.js';
import { CategoryLabel } from '../categoryStyle.jsx';
import { sortAlphabetically } from '../../../shared/categories.js';
import Highlighted from './Highlighted.jsx';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';

/** Category, title, dates and tags of an entry on the detail page. */
export default function EntryHeader({ entry, terms }) {
  return (
    <header className="detail-head detail-head-entry">
      <Box className="detail-title-block">
        <Link to={`/?category=${encodeURIComponent(entry.category)}`} className="category-label-link">
          <CategoryLabel name={entry.category} />
        </Link>
        <Typography variant="h1">
          <Highlighted text={entry.title} terms={terms} anywhere />
        </Typography>
        <Typography className="detail-date">
          Erstellt {formatDate(entry.created)}
          {entry.updated !== entry.created && <> · geändert {formatDate(entry.updated)}</>}
          {entry.lastReviewed && <> · zuletzt kontrolliert {formatDate(entry.lastReviewed)}</>}
        </Typography>
        {entry.tags.length > 0 && (
          <List className="tags" aria-label="Tags">
            {sortAlphabetically(entry.tags).map((t) => (
              <ListItem key={t}>
                <Link to={`/?tag=${encodeURIComponent(t)}`} title={`Alle Einträge mit dem Tag „${t}“`}>
                  <Highlighted text={t} terms={terms} />
                </Link>
              </ListItem>
            ))}
          </List>
        )}
      </Box>
    </header>
  );
}
