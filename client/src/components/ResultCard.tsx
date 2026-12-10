import { useTranslation } from 'react-i18next';
import { FileText, Flag, Images, Paperclip } from 'lucide-react';
import Box from '@mui/material/Box';
import ListItem from '@mui/material/ListItem';
import { photoUrl } from '../api.ts';
import { CategoryLabel, categoryStyle, useCategories } from '../categoryStyle.tsx';
import TagChips from './TagChips.tsx';
import {
  StyledCardCount,
  StyledCardCounts,
  StyledCardHead,
  StyledCardImage,
  StyledCardLabels,
  StyledCardLink,
  StyledCardNoPhoto,
  StyledCardSnippet,
  StyledCardSource,
  StyledCardText,
  StyledCardTitle,
  StyledReviewBadge,
} from './StyledResultCard.tsx';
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
    <StyledReviewBadge
      floating={!isList}
      size='small'
      color='warning'
      icon={<Flag aria-hidden='true' size={14} strokeWidth={2.5} />}
      label={t('review.badge')}
    />
  );

  return (
    <ListItem disablePadding>
      <StyledCardLink to={target} state={linkState} list={isList}>
        <StyledCardImage list={isList}>
          {entry.photo ? (
            <Box component='img' src={photoUrl(entry.photo)} alt='' loading='lazy' decoding='async' />
          ) : (
            <StyledCardNoPhoto className={tone} aria-hidden='true'>
              {entry.attachmentCount > 0 ? (
                <FileText size={isList ? 28 : 40} strokeWidth={1.5} />
              ) : (
                <Icon size={isList ? 28 : 40} strokeWidth={1.5} />
              )}
            </StyledCardNoPhoto>
          )}
          {!isList && reviewBadge}
        </StyledCardImage>
        <StyledCardText list={isList}>
          <StyledCardHead>
            <StyledCardLabels>
              <CategoryLabel name={entry.category} />
              {isList && reviewBadge}
            </StyledCardLabels>
            <StyledCardCounts>
              {entry.photoCount > 1 && (
                <StyledCardCount>
                  <Images aria-hidden='true' size={14} />
                  {t('card.photos', { count: entry.photoCount })}
                </StyledCardCount>
              )}
              {entry.attachmentCount > 0 && (
                <StyledCardCount>
                  <Paperclip aria-hidden='true' size={14} />
                  {t('card.pdfs', { count: entry.attachmentCount })}
                </StyledCardCount>
              )}
            </StyledCardCounts>
          </StyledCardHead>
          <StyledCardTitle variant='h3' list={isList}>
            {entry.title}
          </StyledCardTitle>
          {entry.fromPdf && (
            <StyledCardSource>
              <FileText aria-hidden='true' size={14} />
              <Box component='span'>{t('card.foundIn', { file: entry.fromPdf })}</Box>
            </StyledCardSource>
          )}
          {entry.snippet && <StyledCardSnippet list={isList} dangerouslySetInnerHTML={{ __html: entry.snippet }} />}
          <TagChips tags={entry.tags} isActive={(tag) => active.has(tag.toLocaleLowerCase('de'))} />
        </StyledCardText>
      </StyledCardLink>
    </ListItem>
  );
};

export default ResultCard;
