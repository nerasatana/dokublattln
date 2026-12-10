import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FileText, Flag, Images, Paperclip } from 'lucide-react';
import Box from '@mui/material/Box';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { photoUrl } from '../api.ts';
import { CategoryLabel, categoryStyle, useCategories } from '../categoryStyle.tsx';
import TagChips from './TagChips.tsx';
import type { EntrySummary, SearchResult } from '#shared/types.ts';
import type { View } from '../viewPreference.ts';

interface ResultCardProps {
  entry: EntrySummary & Partial<Pick<SearchResult, 'snippet' | 'fromPdf'>>;
  view?: View;
  searchText?: string;
  activeTags?: string[];
  linkState?: unknown;
}

/**
 * view: 'cards' (tile) or 'list' (row with a small picture).
 * entry.snippet is HTML escaped by the server with only <mark> tags – so dangerouslySetInnerHTML is safe.
 */
const ResultCard = ({ entry, view = 'cards', searchText = '', activeTags = [], linkState }: ResultCardProps) => {
  const { t } = useTranslation();
  const active = new Set(activeTags.map((tag) => tag.toLocaleLowerCase('de')));
  const target = searchText ? `/entry/${entry.id}?q=${encodeURIComponent(searchText)}` : `/entry/${entry.id}`;
  const { Icon, tone } = categoryStyle(entry.category, useCategories());
  const isList = view === 'list';
  const reviewBadge = entry.needsReview && (
    <Box component='span' className='review-badge'>
      <Flag aria-hidden='true' size={14} strokeWidth={2.5} />
      {t('review.badge')}
    </Box>
  );

  return (
    <ListItem className='card'>
      <Link to={target} state={linkState} className='card-link'>
        <Box className='card-image'>
          {entry.photo ? (
            <Box component='img' src={photoUrl(entry.photo)} alt='' loading='lazy' decoding='async' />
          ) : (
            <Box component='span' className={`card-no-photo ${tone}`} aria-hidden='true'>
              {entry.attachmentCount > 0 ? (
                <FileText size={isList ? 28 : 40} strokeWidth={1.5} />
              ) : (
                <Icon size={isList ? 28 : 40} strokeWidth={1.5} />
              )}
            </Box>
          )}
          {!isList && reviewBadge}
        </Box>
        <Box className='card-text'>
          <Stack direction='row' className='card-head'>
            <Box component='span' className='card-labels'>
              <CategoryLabel name={entry.category} />
              {isList && reviewBadge}
            </Box>
            <Box component='span' className='card-counts'>
              {entry.photoCount > 1 && (
                <Box component='span' className='card-pdfs'>
                  <Images aria-hidden='true' size={14} />
                  {t('card.photos', { count: entry.photoCount })}
                </Box>
              )}
              {entry.attachmentCount > 0 && (
                <Box component='span' className='card-pdfs'>
                  <Paperclip aria-hidden='true' size={14} />
                  {t('card.pdfs', { count: entry.attachmentCount })}
                </Box>
              )}
            </Box>
          </Stack>
          <Typography variant='h3' className='card-title'>
            {entry.title}
          </Typography>
          {entry.fromPdf && (
            <Typography className='card-source'>
              <FileText aria-hidden='true' size={14} />
              <Box component='span'>{t('card.foundIn', { file: entry.fromPdf })}</Box>
            </Typography>
          )}
          {entry.snippet && <Typography className='card-snippet' dangerouslySetInnerHTML={{ __html: entry.snippet }} />}
          <TagChips tags={entry.tags} isActive={(tag) => active.has(tag.toLocaleLowerCase('de'))} />
        </Box>
      </Link>
    </ListItem>
  );
};

export default ResultCard;
