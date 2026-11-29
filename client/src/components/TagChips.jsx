import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import { sortAlphabetically } from '../../../shared/categories.js';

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
