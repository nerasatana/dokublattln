import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import { formatDate } from '../helpers.ts';
import { CategoryLabel } from '../categoryStyle.tsx';
import { sortAlphabetically } from '#shared/categories.ts';
import Highlighted from './Highlighted.tsx';
import type { Entry } from '#shared/types.ts';

/** Category, title, dates and tags of an entry on the detail page. */
const EntryHeader = ({ entry, terms }: { entry: Entry; terms?: string[] }) => {
  const { t } = useTranslation();
  return (
    <header className='detail-head detail-head-entry'>
      <Box className='detail-title-block'>
        <Link to={`/?category=${encodeURIComponent(entry.category)}`} className='category-label-link'>
          <CategoryLabel name={entry.category} />
        </Link>
        <Typography variant='h1'>
          <Highlighted text={entry.title} terms={terms} anywhere />
        </Typography>
        <Typography className='detail-date'>
          {t('entry.created', { date: formatDate(entry.created) })}
          {entry.updated !== entry.created && <> · {t('entry.updated', { date: formatDate(entry.updated) })}</>}
          {entry.lastReviewed && <> · {t('entry.lastReviewed', { date: formatDate(entry.lastReviewed) })}</>}
        </Typography>
        {entry.tags.length > 0 && (
          <List className='tags' aria-label={t('tags.label')}>
            {sortAlphabetically(entry.tags).map((tag) => (
              <ListItem key={tag}>
                <Link to={`/?tag=${encodeURIComponent(tag)}`} title={t('entry.tagLink', { tag })}>
                  <Highlighted text={tag} terms={terms} />
                </Link>
              </ListItem>
            ))}
          </List>
        )}
      </Box>
    </header>
  );
};

export default EntryHeader;
