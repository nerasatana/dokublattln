import { useTranslation } from 'react-i18next';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import { sortAlphabetically } from '#shared/categories.ts';

const TagChips = ({ tags, isActive }: { tags: string[]; isActive?: (tag: string) => boolean }) => {
  const { t } = useTranslation();
  if (!tags.length) return null;
  return (
    <List className='card-tags' aria-label={t('tags.label')}>
      {sortAlphabetically(tags).map((tag) => (
        <ListItem key={tag} className={isActive?.(tag) ? 'active' : undefined}>
          {tag}
        </ListItem>
      ))}
    </List>
  );
};

export default TagChips;
