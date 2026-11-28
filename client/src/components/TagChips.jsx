import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import { sortAlphabetically } from '../../../shared/categories.js';

/**
 * Tags of an entry as small chips, alphabetically (.card-tags in styles.css).
 * isActive(tag): optional – marks tags that are currently used as a filter.
 */
export default function TagChips({ tags, isActive }) {
  if (!tags.length) return null;
  return (
    <List className="card-tags" aria-label="Tags">
      {sortAlphabetically(tags).map((t) => (
        <ListItem key={t} className={isActive?.(t) ? 'active' : undefined}>
          {t}
        </ListItem>
      ))}
    </List>
  );
}
