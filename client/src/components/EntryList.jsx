import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Plus } from 'lucide-react';
import { loadEntryPage } from '../api.js';
import Loading from './Loading.jsx';
import Message from './Message.jsx';
import PageNav from './PageNav.jsx';
import ResultCard from './ResultCard.jsx';
import ViewToggle from './ViewToggle.jsx';
import { useViewPreference } from '../viewPreference.js';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';

const PAGE_SIZE = 12;
const SORT_OPTIONS = [
  { value: 'newest', label: 'Neueste zuerst', Icon: ArrowDownWideNarrow },
  { value: 'oldest', label: 'Älteste zuerst', Icon: ArrowUpNarrowWide },
];

/** All entries, page by page – shown on the start page while nothing is searched or filtered. */
export default function EntryList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedPage = Math.max(Number.parseInt(searchParams.get('page'), 10) || 1, 1);
  const sort = searchParams.get('sort') === 'oldest' ? 'oldest' : 'newest';
  const location = useLocation();
  const view = useViewPreference('entry');
  const listTop = useRef(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let stale = false;
    setIsLoading(true);
    loadEntryPage(requestedPage, PAGE_SIZE, sort)
      .then((d) => !stale && setData(d))
      .catch((err) => !stale && setError(err.message))
      .finally(() => !stale && setIsLoading(false));
    return () => {
      stale = true;
    };
  }, [requestedPage, sort]);

  function changeSort(value) {
    const p = new URLSearchParams(searchParams);
    p.delete('page');
    if (value === 'oldest') p.set('sort', 'oldest');
    else p.delete('sort');
    setSearchParams(p);
  }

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
  if (!data) return <Loading delay={200}>Einträge werden geladen …</Loading>;

  if (data.total === 0) {
    return (
      <Box className="empty-state">
        <Typography className="empty-title">Noch keine Einträge vorhanden.</Typography>
        <Typography className="hint">Fotografiere einen Aushang, ein Typenschild oder eine Anleitung.</Typography>
        <Button
          component={Link}
          to="/new"
          variant="contained"
          startIcon={<Plus aria-hidden="true" size={18} strokeWidth={2.5} />}
        >
          Ersten Eintrag anlegen
        </Button>
      </Box>
    );
  }

  return (
    <>
      <Stack direction="row" className="list-head" ref={listTop}>
        <Stack direction="row" className="list-head-text">
          <Typography variant="h2" className="section-title">
            Alle Einträge
          </Typography>
          <Box component="span" className="list-range" role="status">
            {rangeText(data)}
          </Box>
        </Stack>
        <Stack direction="row" className="list-controls">
          <ToggleButtonGroup
            exclusive
            value={sort}
            onChange={(_, value) => value && value !== sort && changeSort(value)}
            aria-label="Sortierung"
          >
            {SORT_OPTIONS.map(({ value, label, Icon }) => (
              <ToggleButton key={value} value={value}>
                <Icon aria-hidden="true" size={16} />
                {label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <ViewToggle page="entry" />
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
}

export function rangeText({ page, pageSize, pageCount, total, entries, sort }) {
  const order = sort === 'oldest' ? 'älteste zuerst' : 'neueste zuerst';
  if (pageCount < 2) return `${total} ${total === 1 ? 'Eintrag' : 'Einträge'}, ${order}`;
  const first = (page - 1) * pageSize + 1;
  const last = first + entries.length - 1;
  return `${first === last ? first : `${first}–${last}`} von ${total}, ${order}`;
}
