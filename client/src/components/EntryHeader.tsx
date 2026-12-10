import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Chip from '@mui/material/Chip';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import { formatDate } from '../helpers.ts';
import { CategoryLabel } from '../categoryStyle.tsx';
import { sortAlphabetically } from '#shared/categories.ts';
import Highlighted from './Highlighted.tsx';
import type { Entry } from '#shared/types.ts';
import { StyledPageHead, StyledPageTitleBlock } from './shared/StyledPageHead.tsx';
import StyledTagChips from './shared/StyledTagChips.tsx';

const EntryHeader = ({ entry, terms }: { entry: Entry; terms?: string[] }) => {
  const { t } = useTranslation();
  return (
    <StyledPageHead divided>
      <StyledPageTitleBlock>
        <CategoryLabel name={entry.category} to={`/?category=${encodeURIComponent(entry.category)}`} />
        <Typography variant='h1'>
          <Highlighted text={entry.title} terms={terms} anywhere />
        </Typography>
        <Typography variant='body2' color='text.secondary'>
          {t('entry.created', { date: formatDate(entry.created) })}
          {entry.updated !== entry.created && <> · {t('entry.updated', { date: formatDate(entry.updated) })}</>}
          {entry.lastReviewed && <> · {t('entry.lastReviewed', { date: formatDate(entry.lastReviewed) })}</>}
        </Typography>
        {entry.tags.length > 0 && (
          <StyledTagChips aria-label={t('tags.label')}>
            {sortAlphabetically(entry.tags).map((tag) => (
              <ListItem key={tag}>
                <Chip
                  component={Link}
                  to={`/?tag=${encodeURIComponent(tag)}`}
                  title={t('entry.tagLink', { tag })}
                  clickable
                  variant='outlined'
                  label={<Highlighted text={tag} terms={terms} />}
                />
              </ListItem>
            ))}
          </StyledTagChips>
        )}
      </StyledPageTitleBlock>
    </StyledPageHead>
  );
};

export default EntryHeader;
