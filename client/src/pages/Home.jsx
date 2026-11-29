import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ChevronLeft,
  ChevronRight,
  Flag,
  LayoutGrid,
  Plus,
  Search,
} from 'lucide-react';
import { loadReviewCount, loadEntryPage, search } from '../api.js';
import { categoryStyle } from '../categoryStyle.jsx';
import { useFlashMessage, usePageTitle } from '../helpers.js';
import { CATEGORIES } from '../../../shared/categories.js';
import Loading from '../components/Loading.jsx';
import Message from '../components/Message.jsx';
import ResultCard from '../components/ResultCard.jsx';
import TagFilter from '../components/TagFilter.jsx';
import DateFilter, { periodText, validDay } from '../components/DateFilter.jsx';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import FilterChip from '../components/FilterChip.jsx';
import Pagination from '@mui/material/Pagination';
import PaginationItem from '@mui/material/PaginationItem';

const DEBOUNCE_MS = 200;
const PAGE_SIZE = 12;
const SORT_OPTIONS = [
  { value: 'newest', label: 'Neueste zuerst', Icon: ArrowDownWideNarrow },
  { value: 'oldest', label: 'Älteste zuerst', Icon: ArrowUpNarrowWide },
];

// Search text and filters live in the URL – so "back" from the detail page returns to the same results.
export default function Home() {
  const message = useFlashMessage();
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? '';
  const tags = searchParams.getAll('tag');
  const reviewOnly = searchParams.get('review') === '1';
  const from = validDay(searchParams.get('from'));
  const to = validDay(searchParams.get('to'));
  const listPage = Number.parseInt(searchParams.get('page'), 10) || 1;
  usePageTitle(
    q
      ? `Suche: ${q}`
      : category ||
          (tags.length
            ? `Tags: ${tags.join(', ')}`
            : reviewOnly
              ? 'Zu kontrollieren'
              : from || to
                ? `Erstellt ${periodText(from, to)}`
                : listPage > 1
                  ? `Startseite (Seite ${listPage})`
                  : 'Startseite'),
  );

  const [reviewCount, setReviewCount] = useState(null);
  useEffect(() => {
    loadReviewCount()
      .then((r) => setReviewCount(r.count))
      .catch(() => {});
  }, []);

  // Field content; copied into the URL only after a short typing pause
  const [inputText, setInputText] = useState(q);
  const timer = useRef(null);

  // URL changed from outside (back button, tile link) → sync the field
  useEffect(() => {
    setInputText((prev) => (prev.trim() === q.trim() ? prev : q));
  }, [q]);

  function updateUrl(changes) {
    const p = new URLSearchParams(searchParams);
    p.delete('page'); // new search or filter → the entry list page no longer applies
    for (const [key, value] of Object.entries(changes)) {
      p.delete(key);
      for (const w of [].concat(value)) if (w) p.append(key, w);
    }
    setSearchParams(p, { replace: true }); // don't store every keystroke in history
  }

  function handleInputChange(event) {
    const value = event.target.value;
    setInputText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => updateUrl({ q: value.trim() }), DEBOUNCE_MS);
  }

  function searchNow(event) {
    event.preventDefault();
    clearTimeout(timer.current);
    updateUrl({ q: inputText.trim() });
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  const searchActive = Boolean(q.trim() || category || tags.length || reviewOnly || from || to);

  return (
    <section>
      <Typography variant="h1" className="sr-only">
        Dokublattln – Suche
      </Typography>
      <Message kind="success">{message}</Message>

      <form className="search-area" role="search" onSubmit={searchNow}>
        <label htmlFor="search" className="search-heading">
          Was suchst du?
        </label>
        <TextField
          id="search"
          type="search"
          fullWidth
          value={inputText}
          onChange={handleInputChange}
          placeholder="z. B. Sterilisator, Notfall, Hygieneplan …"
          autoComplete="off"
          autoFocus
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start" sx={{ color: 'var(--text-muted)', ml: '0.3rem', mr: '0.85rem' }}>
                  <Search aria-hidden="true" size={22} />
                </InputAdornment>
              ),
            },
          }}
          // The big search field of the start page
          sx={{
            '& .MuiInputBase-root': { borderRadius: '14px', boxShadow: 'var(--shadow-2)', fontSize: '1.2rem' },
            '& .MuiInputBase-input': { py: '1rem', pr: '1.2rem', height: 'auto', lineHeight: 1.55 },
          }}
        />

        <Stack direction="row" className="chips" role="group" aria-label="Nach Kategorie oder Kontrolle filtern">
          {['', ...CATEGORIES].map((k) => {
            const Icon = k ? categoryStyle(k).Icon : LayoutGrid;
            return (
              <FilterChip
                key={k || 'all'}
                icon={<Icon aria-hidden="true" size={16} />}
                label={k || 'Alle'}
                pressed={category === k}
                onClick={() => updateUrl({ category: k })}
              />
            );
          })}
          <span className="chips-divider" aria-hidden="true" />
          <FilterChip
            tone="warning"
            icon={<Flag aria-hidden="true" size={16} />}
            label="Zu kontrollieren"
            count={reviewCount ?? undefined}
            pressed={reviewOnly}
            onClick={() => updateUrl({ review: reviewOnly ? '' : '1' })}
          />
        </Stack>

        <TagFilter selected={tags} onChange={(tags) => updateUrl({ tag: tags })} />
        <DateFilter from={from} to={to} onChange={(period) => updateUrl(period)} />
      </form>

      {searchActive ? (
        <SearchResults q={q.trim()} category={category} tags={tags} reviewOnly={reviewOnly} from={from} to={to} />
      ) : (
        <HomeContent />
      )}
    </section>
  );
}

function SearchResults({ q, category, tags, reviewOnly, from, to }) {
  // As a string, so the effect doesn't restart on every render (new array)
  const tagKey = JSON.stringify(tags);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const location = useLocation();

  useEffect(() => {
    // Ignore responses to older requests, otherwise a slow result overwrites the newer one.
    let stale = false;
    setIsLoading(true);
    setError('');
    search({ q, category, tags, reviewOnly, from, to })
      .then((r) => !stale && setResult(r))
      .catch((err) => !stale && setError(err.message))
      .finally(() => !stale && setIsLoading(false));
    return () => {
      stale = true;
    };
    // tagKey stands for tags (a new array on every render would restart the search endlessly)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, category, tagKey, reviewOnly, from, to]);

  if (error) return <Message>{error}</Message>;
  if (!result) return null;

  const { results, truncated, corrected } = result;
  // A misspelled word was replaced by the server: highlight and link with the text actually searched
  const searched = corrected ?? q;
  // For the detail page: page through exactly these results and return here
  const linkState = {
    pager: {
      list: results.map(({ id, title }) => ({ id, title })),
      returnTo: location.pathname + location.search,
    },
  };
  return (
    <Box className={isLoading ? 'results loading' : 'results'} aria-busy={isLoading}>
      <Typography className="result-count" role="status">
        {corrected && (
          <span className="correction-note">
            Keine Treffer für „{q}“ – gesucht wurde stattdessen nach der ähnlichen Schreibweise.
          </span>
        )}{' '}
        {resultsText(results.length, truncated, searched, { category, tags, reviewOnly, from, to })}
      </Typography>

      {results.length === 0 ? (
        <Box className="empty-state">
          <Search className="empty-icon" aria-hidden="true" size={40} />
          <Typography className="empty-title">Dazu gibt es noch keinen Eintrag.</Typography>
          {q && (
            <Typography className="hint">
              Tipp: Kürzere Suchwörter finden mehr – „steril“ findet auch „Sterilisator“. Die Suche findet aber nur
              Wortanfänge: „wartung“ findet nicht „Gerätewartung“.
            </Typography>
          )}
          <Button
            component={Link}
            to="/new"
            variant="contained"
            startIcon={<Plus aria-hidden="true" size={18} strokeWidth={2.5} />}
          >
            Neuer Eintrag
          </Button>
        </Box>
      ) : (
        <List className="cards">
          {results.map((e) => (
            <ResultCard key={e.id} entry={e} searchText={searched} activeTags={tags} linkState={linkState} />
          ))}
        </List>
      )}
      {truncated && (
        <Typography className="hint">
          Es werden die 50 besten Treffer angezeigt. Ein genaueres Suchwort hilft.
        </Typography>
      )}
    </Box>
  );
}

function resultsText(count, truncated, q, { category, tags, reviewOnly, from, to }) {
  if (reviewOnly && !q && !category && !tags.length && !from && !to) {
    if (count === 0) return 'Zurzeit ist nichts zur Kontrolle markiert.';
    return `${count} ${count === 1 ? 'Eintrag ist' : 'Einträge sind'} zur Kontrolle markiert`;
  }
  // More than 3 tags are only counted – they are listed right above under "Ausgewählt"
  const tagText =
    tags.length > 3
      ? ` mit einem der ${tags.length} ausgewählten Tags`
      : tags.length
        ? ` mit dem Tag ${tags.map((t) => `„${t}“`).join(' oder ')}`
        : '';
  const inCategory =
    (category ? ` in ${category}` : '') +
    tagText +
    (from || to ? `, erstellt ${periodText(from, to)}` : '') +
    (reviewOnly ? ', zur Kontrolle markiert' : '');
  if (!q) {
    if (count === 0) return `${reviewOnly ? 'Keine' : 'Noch keine'} Einträge${inCategory}.`;
    return `${truncated ? 'Mehr als ' : ''}${count} ${count === 1 ? 'Eintrag' : 'Einträge'}${inCategory}`;
  }
  if (count === 0) return `Keine Treffer für „${q}“${inCategory}.`;
  return `${truncated ? 'Mehr als ' : ''}${count} Treffer für „${q}“${inCategory}`;
}

function HomeContent() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedPage = Math.max(Number.parseInt(searchParams.get('page'), 10) || 1, 1);
  const sort = searchParams.get('sort') === 'oldest' ? 'oldest' : 'newest';
  const location = useLocation();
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

  // New order → start again on page 1
  function changeSort(value) {
    const p = new URLSearchParams(searchParams);
    p.delete('page');
    if (value === 'oldest') p.set('sort', 'oldest');
    else p.delete('sort');
    setSearchParams(p);
  }

  // On a page change (not on first load) scroll back to the start of the list
  const firstLoad = useRef(true);
  useEffect(() => {
    if (firstLoad.current) {
      firstLoad.current = false;
      return;
    }
    listTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [requestedPage]);

  if (error) return <Message>{error}</Message>;
  // First load only – later page changes keep the old list visible (dimmed via .loading)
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
          <span className="list-range" role="status">
            {rangeText(data)}
          </span>
        </Stack>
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
      </Stack>
      <List className={isLoading ? 'cards loading' : 'cards'} aria-busy={isLoading}>
        {data.entries.map((e) => (
          <ResultCard key={e.id} entry={e} linkState={{ homePage: location.pathname + location.search }} />
        ))}
      </List>
      <PageNav page={data.page} pageCount={data.pageCount} />
    </>
  );
}

// Page numbers below the list: MUI Pagination, each item a router link (page in the URL, "back" works).
// 2.25rem squares, the current page filled in the main colour.
const PAGE_NAV_SX = {
  '& .MuiPagination-ul': { gap: '0.25rem', justifyContent: 'center' },
  '& .MuiPaginationItem-root': {
    minWidth: '2.25rem',
    height: '2.25rem',
    m: 0,
    px: '0.4rem',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-small)',
    background: 'var(--surface)',
    color: 'var(--text)',
    font: 'inherit',
    fontWeight: 600,
    fontVariantNumeric: 'tabular-nums',
  },
  '& .MuiPaginationItem-root:hover': { borderColor: 'var(--primary)', background: 'var(--surface-2)' },
  '& .MuiPaginationItem-root.Mui-selected, & .MuiPaginationItem-root.Mui-selected:hover': {
    background: 'var(--primary)',
    borderColor: 'var(--primary)',
    color: 'var(--on-primary)',
  },
  // Previous / next: framed like the secondary buttons
  '& .MuiPaginationItem-previousNext': {
    borderColor: 'var(--border-strong)',
    borderRadius: '10px',
    boxShadow: 'var(--shadow-1)',
  },
  '& li:first-of-type .MuiPaginationItem-previousNext': { mr: '0.25rem' },
  '& li:last-of-type .MuiPaginationItem-previousNext': { ml: '0.25rem' },
  '& .MuiPaginationItem-root.Mui-disabled': { opacity: 0.45 },
  '& .MuiPaginationItem-ellipsis': { border: 0, background: 'none', minWidth: '1.25rem', color: 'var(--text-muted)' },
};

const PAGE_LABELS = { previous: 'Vorherige Seite', next: 'Nächste Seite', first: 'Erste Seite', last: 'Letzte Seite' };

function PageNav({ page, pageCount }) {
  const [searchParams] = useSearchParams();
  if (pageCount < 2) return null;

  const pageLink = (n) => {
    const p = new URLSearchParams(searchParams);
    if (n > 1) p.set('page', String(n));
    else p.delete('page');
    const s = p.toString();
    return s ? `/?${s}` : '/';
  };

  return (
    <Pagination
      className="page-nav"
      aria-label="Seiten der Einträge"
      page={page}
      count={pageCount}
      siblingCount={1}
      boundaryCount={1}
      getItemAriaLabel={(type, n) => (type === 'page' ? `Seite ${n}` : PAGE_LABELS[type])}
      renderItem={(item) =>
        item.type.endsWith('ellipsis') ? (
          <PaginationItem {...item} />
        ) : (
          <PaginationItem
            {...item}
            component={Link}
            to={pageLink(item.page)}
            slots={{ previous: ChevronLeft, next: ChevronRight }}
            title={item.type === 'page' ? undefined : PAGE_LABELS[item.type]}
          />
        )
      }
      sx={PAGE_NAV_SX}
    />
  );
}

function rangeText({ page, pageSize, pageCount, total, entries, sort }) {
  const order = sort === 'oldest' ? 'älteste zuerst' : 'neueste zuerst';
  if (pageCount < 2) return `${total} ${total === 1 ? 'Eintrag' : 'Einträge'}, ${order}`;
  const first = (page - 1) * pageSize + 1;
  const last = first + entries.length - 1;
  return `${first === last ? first : `${first}–${last}`} von ${total}, ${order}`;
}
