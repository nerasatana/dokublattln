import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Flag, LayoutGrid, Search } from 'lucide-react';
import Box from '@mui/material/Box';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { loadReviewCount } from '../api.js';
import { categoryStyle, useCategories } from '../categoryStyle.jsx';
import { useFlashMessage, usePageTitle } from '../helpers.js';
import Message from '../components/Message.jsx';
import TagFilter from '../components/TagFilter.jsx';
import FilterChip from '../components/FilterChip.jsx';
import SearchResults from '../components/SearchResults.jsx';
import EntryList from '../components/EntryList.jsx';
import ScrollToTop from '../components/ScrollToTop.jsx';

const DEBOUNCE_MS = 200;

// Search text and filters live in the URL – so "back" from the detail page returns to the same results.
export default function Home() {
  const { t } = useTranslation();
  const message = useFlashMessage();
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? '';
  const tags = searchParams.getAll('tag');
  const reviewOnly = searchParams.get('review') === '1';
  const listPage = Number.parseInt(searchParams.get('page'), 10) || 1;
  usePageTitle(
    q
      ? t('home.titleSearch', { q })
      : category ||
          (tags.length
            ? t('home.titleTags', { tags: tags.join(', ') })
            : reviewOnly
              ? t('review.badge')
              : listPage > 1
                ? t('home.titlePage', { page: listPage })
                : t('home.title')),
  );

  const categories = useCategories();
  const [reviewCount, setReviewCount] = useState(null);
  useEffect(() => {
    loadReviewCount()
      .then((r) => setReviewCount(r.count))
      .catch(() => {});
  }, []);

  const [inputText, setInputText] = useState(q);
  const timer = useRef(null);

  useEffect(() => {
    setInputText((prev) => (prev.trim() === q.trim() ? prev : q));
  }, [q]);

  function updateUrl(changes) {
    const p = new URLSearchParams(searchParams);
    p.delete('page');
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
      <Typography variant="h1" className="sr-only">
        {t('home.heading')}
      </Typography>
      <Message kind="success">{message}</Message>

      <form className="search-area" role="search" onSubmit={searchNow}>
        <Box component="label" htmlFor="search" className="search-heading">
          {t('home.searchHeading')}
        </Box>
        <TextField
          id="search"
          type="search"
          fullWidth
          value={inputText}
          onChange={handleInputChange}
          placeholder={t('home.searchPlaceholder')}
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
          sx={{
            '& .MuiInputBase-root': {
              borderRadius: 'var(--radius)',
              boxShadow: 'var(--shadow-2)',
              fontSize: 'var(--font-xl)',
            },
            '& .MuiInputBase-input': { py: '1rem', pr: '1.2rem', height: 'auto', lineHeight: 1.55 },
          }}
        />

        <Stack direction="row" className="chips" role="group" aria-label={t('home.filterLabel')}>
          {['', ...categories.map((c) => c.name)].map((k) => {
            const Icon = k ? categoryStyle(k, categories).Icon : LayoutGrid;
            return (
              <FilterChip
                key={k || 'all'}
                icon={<Icon aria-hidden="true" size={16} />}
                label={k || t('home.all')}
                pressed={category === k}
                onClick={() => updateUrl({ category: k })}
              />
            );
          })}
          <Box component="span" className="chips-divider" aria-hidden="true" />
          <FilterChip
            tone="warning"
            icon={<Flag aria-hidden="true" size={16} />}
            label={t('review.badge')}
            count={reviewCount ?? undefined}
            pressed={reviewOnly}
            onClick={() => updateUrl({ review: reviewOnly ? '' : '1' })}
          />
        </Stack>

        <TagFilter selected={tags} onChange={(tags) => updateUrl({ tag: tags })} />
      </form>

      {searchActive ? (
        <SearchResults q={q.trim()} category={category} tags={tags} reviewOnly={reviewOnly} />
      ) : (
        <EntryList />
      )}
      <ScrollToTop />
    </section>
  );
}
