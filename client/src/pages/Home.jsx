import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowDownWideNarrow, ArrowUpNarrowWide, ChevronLeft, ChevronRight, Flag, LayoutGrid, Plus, Search } from 'lucide-react';
import { loadReviewCount, loadEntryPage, search } from '../api.js';
import { categoryStyle } from '../categoryStyle.jsx';
import { useFlashMessage, usePageTitle } from '../helpers.js';
import { CATEGORIES } from '../../../shared/categories.js';
import Message from '../components/Message.jsx';
import ResultCard from '../components/ResultCard.jsx';
import TagFilter from '../components/TagFilter.jsx';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import FilterChip from '../components/FilterChip.jsx';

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
  const listPage = Number.parseInt(searchParams.get('page'), 10) || 1;
  usePageTitle(
    q
      ? `Suche: ${q}`
      : category ||
          (tags.length
            ? `Tags: ${tags.join(', ')}`
            : reviewOnly
              ? 'Zu kontrollieren'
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

  const searchActive = Boolean(q.trim() || category || tags.length || reviewOnly);

  return (
    <section>
      <Typography variant="h1" className="sr-only">Dokublattln – Suche</Typography>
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
          // The big search field of the start page, as .search-field before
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
      </form>

      {searchActive ? <SearchResults q={q.trim()} category={category} tags={tags} reviewOnly={reviewOnly} /> : <HomeContent />}
    </section>
  );
}

function SearchResults({ q, category, tags, reviewOnly }) {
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
    search(q, category, tags, reviewOnly)
      .then((r) => !stale && setResult(r))
      .catch((err) => !stale && setError(err.message))
      .finally(() => !stale && setIsLoading(false));
    return () => {
      stale = true;
    };
  }, [q, category, tagKey, reviewOnly]);

  if (error) return <Message>{error}</Message>;
  if (!result) return null;

  const { results, truncated } = result;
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
        {resultsText(results.length, truncated, q, category, tags, reviewOnly)}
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
            <ResultCard key={e.id} entry={e} searchText={q} activeTags={tags} linkState={linkState} />
          ))}
        </List>
      )}
      {truncated && <Typography className="hint">Es werden die 50 besten Treffer angezeigt. Ein genaueres Suchwort hilft.</Typography>}
    </Box>
  );
}

function resultsText(count, truncated, q, category, tags, reviewOnly) {
  if (reviewOnly && !q && !category && !tags.length) {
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
  const inCategory = (category ? ` in ${category}` : '') + tagText + (reviewOnly ? ', zur Kontrolle markiert' : '');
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
  if (!data) return null;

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
          <Typography variant="h2" className="section-title">Alle Einträge</Typography>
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

/** Page numbers to show: first, last, current ± 1; gaps become "…" (null). */
function visiblePages(page, pageCount) {
  const wanted = new Set([1, pageCount, page - 1, page, page + 1]);
  const pages = [...wanted].filter((n) => n >= 1 && n <= pageCount).sort((a, b) => a - b);
  const result = [];
  for (const n of pages) {
    const last = result[result.length - 1];
    if (last != null && n - last === 2) result.push(last + 1); // a single missing number instead of "…"
    else if (last != null && n - last > 2) result.push(null);
    result.push(n);
  }
  return result;
}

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

  const step = (n, direction) => {
    const back = direction === 'back';
    const Icon = back ? ChevronLeft : ChevronRight;
    const label = back ? 'Vorherige Seite' : 'Nächste Seite';
    const content = <Icon aria-hidden="true" size={18} />;
    const exists = n >= 1 && n <= pageCount;
    return exists ? (
      <Link to={pageLink(n)} className="btn btn-secondary btn-small page-nav-step" aria-label={label} title={label}>
        {content}
      </Link>
    ) : (
      <span className="btn btn-secondary btn-small page-nav-step" aria-disabled="true" aria-label={label}>
        {content}
      </span>
    );
  };

  return (
    <nav className="page-nav" aria-label="Seiten der Einträge">
      {step(page - 1, 'back')}
      <List component="ol" className="page-nav-numbers">
        {visiblePages(page, pageCount).map((n, i) =>
          n == null ? (
            <ListItem key={`gap-${i}`} className="page-nav-gap" aria-hidden="true">
              …
            </ListItem>
          ) : (
            <ListItem key={n}>
              <Link
                to={pageLink(n)}
                className="page-nav-number"
                aria-current={n === page ? 'page' : undefined}
                aria-label={`Seite ${n}`}
              >
                {n}
              </Link>
            </ListItem>
          ),
        )}
      </List>
      {step(page + 1, 'next')}
    </nav>
  );
}

function rangeText({ page, pageSize, pageCount, total, entries, sort }) {
  const order = sort === 'oldest' ? 'älteste zuerst' : 'neueste zuerst';
  if (pageCount < 2) return `${total} ${total === 1 ? 'Eintrag' : 'Einträge'}, ${order}`;
  const first = (page - 1) * pageSize + 1;
  const last = first + entries.length - 1;
  return `${first === last ? first : `${first}–${last}`} von ${total}, ${order}`;
}
