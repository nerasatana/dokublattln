import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Search } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { search } from '../api.ts';
import Message from './Message.tsx';
import ResultCard from './ResultCard.tsx';
import ViewToggle from './ViewToggle.tsx';
import { useViewPreference } from '../viewPreference.ts';
import i18n from '../i18n.ts';
import { errorMessage } from '../helpers.ts';
import type { SearchResponse } from '#shared/types.ts';
import StyledCards from './shared/StyledCards.tsx';
import StyledEmptyState from './shared/StyledEmptyState.tsx';
import { StyledCorrectionNote, StyledResultCount, StyledResultsHead } from './StyledSearchResults.tsx';

interface SearchResultsProps {
  q: string;
  category: string;
  tags: string[];
  reviewOnly: boolean;
}

const SearchResults = ({ q, category, tags, reviewOnly }: SearchResultsProps) => {
  const { t } = useTranslation();
  const tagKey = JSON.stringify(tags);
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const location = useLocation();
  const view = useViewPreference('entry');

  useEffect(() => {
    // Ignore responses to older requests, otherwise a slow result overwrites the newer one.
    let stale = false;
    setIsLoading(true);
    setError('');
    search(q, category, tags, reviewOnly)
      .then((r) => !stale && setResult(r))
      .catch((err) => !stale && setError(errorMessage(err)))
      .finally(() => !stale && setIsLoading(false));
    return () => {
      stale = true;
    };
    // tagKey stands for tags (a new array on every render would restart the search endlessly)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, category, tagKey, reviewOnly]);

  if (error) return <Message>{error}</Message>;
  if (!result) return null;

  const { results, truncated, corrected } = result;
  const searched = corrected ?? q;
  // For the detail page: page through exactly these results and return here
  const linkState = {
    pager: {
      list: results.map(({ id, title }) => ({ id, title })),
      returnTo: location.pathname + location.search,
    },
  };
  return (
    <Box aria-busy={isLoading}>
      <StyledResultsHead>
        <StyledResultCount role='status'>
          {corrected && <StyledCorrectionNote>{t('search.corrected', { q })}</StyledCorrectionNote>}{' '}
          {resultsText(results.length, truncated, searched, category, tags, reviewOnly)}
        </StyledResultCount>
        {results.length > 0 && <ViewToggle page='entry' />}
      </StyledResultsHead>

      {results.length === 0 ? (
        <StyledEmptyState variant='outlined'>
          <Search aria-hidden='true' size={40} />
          <Typography variant='h6' component='p'>
            {t('search.emptyTitle')}
          </Typography>
          {q && <Typography color='text.secondary'>{t('search.tip')}</Typography>}
          <Button
            component={Link}
            to='/new'
            variant='contained'
            startIcon={<Plus aria-hidden='true' size={18} strokeWidth={2.5} />}
          >
            {t('nav.newEntry')}
          </Button>
        </StyledEmptyState>
      ) : (
        <StyledCards list={view === 'list'} loading={isLoading}>
          {results.map((e) => (
            <ResultCard
              key={e.id}
              entry={e}
              view={view}
              searchText={searched}
              activeTags={tags}
              linkState={linkState}
            />
          ))}
        </StyledCards>
      )}
      {truncated && <Typography color='text.secondary'>{t('search.truncated')}</Typography>}
    </Box>
  );
};

export default SearchResults;

export const resultsText = (
  count: number,
  truncated: boolean,
  q: string,
  category: string,
  tags: string[],
  reviewOnly: boolean,
): string => {
  const t = i18n.t.bind(i18n);
  if (reviewOnly && !q && !category && !tags.length) {
    return count === 0 ? t('search.reviewNone') : t('search.reviewCount', { count });
  }
  const quotedTags = tags.map((tag) => t('search.quoted', { text: tag })).join(t('search.or'));
  const tagText =
    tags.length > 3
      ? t('search.withAnyTag', { count: tags.length })
      : tags.length
        ? t('search.withTag', { tags: quotedTags })
        : '';
  const filter =
    (category ? t('search.inCategory', { category }) : '') + tagText + (reviewOnly ? t('search.flaggedSuffix') : '');
  if (!q) {
    if (count === 0) return t(reviewOnly ? 'search.noEntries' : 'search.noEntriesYet', { filter });
    return t(truncated ? 'search.entriesMore' : 'search.entries', { count, filter });
  }
  if (count === 0) return t('search.noHits', { q, filter });
  return t(truncated ? 'search.hitsMore' : 'search.hits', { count, q, filter });
};
