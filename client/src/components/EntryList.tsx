import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Plus } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { loadEntryPage } from '../api.ts';
import i18n from '../i18n.ts';
import Loading from './Loading.tsx';
import Message from './Message.tsx';
import PageNav from './PageNav.tsx';
import ResultCard from './ResultCard.tsx';
import ViewToggle from './ViewToggle.tsx';
import { useViewPreference } from '../viewPreference.ts';
import { errorMessage } from '../helpers.ts';
import type { EntryPage, Sort } from '#shared/types.ts';

const PAGE_SIZE = 12;
const SORT_OPTIONS = [
  { value: 'newest', Icon: ArrowDownWideNarrow },
  { value: 'oldest', Icon: ArrowUpNarrowWide },
] as const;

/** All entries, page by page – shown on the start page while nothing is searched or filtered. */
const EntryList = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedPage = Math.max(Number.parseInt(searchParams.get('page') ?? '', 10) || 1, 1);
  const sort = searchParams.get('sort') === 'oldest' ? 'oldest' : 'newest';
  const location = useLocation();
  const view = useViewPreference('entry');
  const listTop = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<EntryPage | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let stale = false;
    setIsLoading(true);
    loadEntryPage(requestedPage, PAGE_SIZE, sort)
      .then((d) => !stale && setData(d))
      .catch((err) => !stale && setError(errorMessage(err)))
      .finally(() => !stale && setIsLoading(false));
    return () => {
      stale = true;
    };
  }, [requestedPage, sort]);

  const changeSort = (value: Sort) => {
    const p = new URLSearchParams(searchParams);
    p.delete('page');
    if (value === 'oldest') p.set('sort', 'oldest');
    else p.delete('sort');
    setSearchParams(p);
  };

  const firstLoad = useRef(true);
  useEffect(() => {
    if (firstLoad.current) {
      firstLoad.current = false;
      return;
    }
    listTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [requestedPage]);

  if (error) return <Message>{error}</Message>;
  // First load only – later page changes keep the old list visible (dimmed)
  if (!data) return <Loading delay={200}>{t('entries.loading')}</Loading>;

  if (data.total === 0) {
    return (
      <Box className='empty-state'>
        <Typography className='empty-title'>{t('entries.emptyTitle')}</Typography>
        <Typography className='hint'>{t('entries.emptyHint')}</Typography>
        <Button
          component={Link}
          to='/new'
          variant='contained'
          startIcon={<Plus aria-hidden='true' size={18} strokeWidth={2.5} />}
        >
          {t('entries.createFirst')}
        </Button>
      </Box>
    );
  }

  return (
    <>
      <Stack direction='row' className='list-head' ref={listTop}>
        <Stack direction='row' className='list-head-text'>
          <Typography variant='h2' className='section-title'>
            {t('entries.all')}
          </Typography>
          <Box component='span' className='list-range' role='status'>
            {rangeText(data)}
          </Box>
        </Stack>
        <Stack direction='row' className='list-controls'>
          <ToggleButtonGroup
            exclusive
            value={sort}
            onChange={(_, value) => value && value !== sort && changeSort(value)}
            aria-label={t('entries.sort')}
          >
            {SORT_OPTIONS.map(({ value, Icon }) => (
              <ToggleButton key={value} value={value}>
                <Icon aria-hidden='true' size={16} />
                {t(`entries.${value}`)}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <ViewToggle page='entry' />
        </Stack>
      </Stack>
      <List
        className={`cards${view === 'list' ? ' list-view' : ''}${isLoading ? ' loading' : ''}`}
        aria-busy={isLoading}
      >
        {data.entries.map((e) => (
          <ResultCard key={e.id} entry={e} view={view} linkState={{ homePage: location.pathname + location.search }} />
        ))}
      </List>
      <PageNav page={data.page} pageCount={data.pageCount} />
    </>
  );
};

export default EntryList;

export const rangeText = ({ page, pageSize, pageCount, total, entries, sort }: EntryPage): string => {
  const order = i18n.t(sort === 'oldest' ? 'entries.oldestLower' : 'entries.newestLower');
  if (pageCount < 2) return i18n.t('entries.rangeAll', { count: total, order });
  const first = (page - 1) * pageSize + 1;
  const last = first + entries.length - 1;
  return i18n.t('entries.range', { range: first === last ? first : `${first}–${last}`, total, order });
};
