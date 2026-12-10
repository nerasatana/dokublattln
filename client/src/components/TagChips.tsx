import { useTranslation } from 'react-i18next';
import Chip from '@mui/material/Chip';
import ListItem from '@mui/material/ListItem';
import { sortAlphabetically } from '#shared/categories.ts';
import StyledTagChips from './shared/StyledTagChips.tsx';

const TagChips = ({ tags, isActive }: { tags: string[]; isActive?: (tag: string) => boolean }) => {
  const { t } = useTranslation();
  if (!tags.length) return null;
  return (
    <StyledTagChips aria-label={t('tags.label')}>
      {sortAlphabetically(tags).map((tag) => (
        <ListItem key={tag}>
          <Chip size='small' variant='outlined' color={isActive?.(tag) ? 'primary' : 'default'} label={tag} />
        </ListItem>
      ))}
    </StyledTagChips>
  );
};

export default TagChips;
