import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ExternalLink, Files } from 'lucide-react';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import { searchSimilar } from '../api.ts';
import type { SimilarEntry } from '#shared/types.ts';
import { CategoryLabel } from '../categoryStyle.tsx';
import StyledVisuallyHidden from './shared/StyledVisuallyHidden.tsx';
import {
  StyledSimilar,
  StyledSimilarHead,
  StyledSimilarLink,
  StyledSimilarList,
  StyledSimilarShared,
  StyledSimilarTitle,
} from './StyledSimilarEntries.tsx';

const DEBOUNCE_MS = 600;

const SimilarEntries = ({ title, tags, text }: { title: string; tags: string; text: string }) => {
  const { t } = useTranslation();
  const [results, setResults] = useState<SimilarEntry[]>([]);

  useEffect(() => {
    let stale = false;
    const timer = setTimeout(() => {
      searchSimilar({ title, tags, text: text.slice(0, 20_000) })
        .then((r) => !stale && setResults(r))
        .catch(() => !stale && setResults([]));
    }, DEBOUNCE_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [title, tags, text]);

  const heading = t('similar.heading', { count: results.length });

  return (
    <>
      {/* Always present so screen readers reliably announce new results */}
      <StyledVisuallyHidden role='status'>
        {results.length > 0 ? t('similar.announce', { heading }) : ''}
      </StyledVisuallyHidden>

      {results.length > 0 && (
        <StyledSimilar aria-labelledby='similar-title'>
          <StyledSimilarTitle id='similar-title'>
            <Files aria-hidden='true' size={18} />
            {heading}
          </StyledSimilarTitle>
          <Typography color='text.secondary'>{t('similar.help')}</Typography>
          <StyledSimilarList>
            {results.map((e) => (
              <ListItem key={e.id} disablePadding>
                <StyledSimilarLink href={`/entry/${e.id}`} target='_blank' rel='noreferrer' underline='none'>
                  <StyledSimilarHead>
                    <CategoryLabel name={e.category} />
                    {e.title}
                    <ExternalLink aria-hidden='true' size={15} />
                    <StyledVisuallyHidden component='span'> {t('common.opensInNewTab')}</StyledVisuallyHidden>
                  </StyledSimilarHead>
                  <StyledSimilarShared>
                    {t('similar.shared', { words: e.shared.slice(0, 6).join(', ') })}
                  </StyledSimilarShared>
                </StyledSimilarLink>
              </ListItem>
            ))}
          </StyledSimilarList>
        </StyledSimilar>
      )}
    </>
  );
};

export default SimilarEntries;
