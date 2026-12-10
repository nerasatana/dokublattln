import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Flag, LayoutGrid, Search } from 'lucide-react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { loadReviewCount } from '../api.ts';
import { categoryStyle, useCategories } from '../categoryStyle.tsx';
import { useFlashMessage, usePageTitle } from '../helpers.ts';
import Message from '../components/Message.tsx';
import TagFilter from '../components/TagFilter.tsx';
import SearchResults from '../components/SearchResults.tsx';
import EntryList from '../components/EntryList.tsx';
import ScrollToTop from '../components/ScrollToTop.tsx';

const DEBOUNCE_MS = 200;

// Search text and filters live in the URL – so "back" from the detail page returns to the same results.
const Home = () => {
  const { t } = useTranslation();
  const message = useFlashMessage();
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? '';
  const tags = searchParams.getAll('tag');
  const reviewOnly = searchParams.get('review') === '1';
  const listPage = Number.parseInt(searchParams.get('page') ?? '', 10) || 1;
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
  const [reviewCount, setReviewCount] = useState<number | null>(null);
  useEffect(() => {
    loadReviewCount()
      .then((r) => setReviewCount(r.count))
      .catch(() => {});
  }, []);

  const [inputText, setInputText] = useState(q);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    setInputText((prev) => (prev.trim() === q.trim() ? prev : q));
  }, [q]);

  const updateUrl = (changes: Record<string, string | string[]>) => {
    const p = new URLSearchParams(searchParams);
    p.delete('page');
    for (const [key, value] of Object.entries(changes)) {
      p.delete(key);
      for (const w of ([] as string[]).concat(value)) if (w) p.append(key, w);
    }
    setSearchParams(p, { replace: true }); // don't store every keystroke in history
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = event.target.value;
    setInputText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => updateUrl({ q: value.trim() }), DEBOUNCE_MS);
  };

  const searchNow = (event: FormEvent) => {
    event.preventDefault();
    clearTimeout(timer.current);
    updateUrl({ q: inputText.trim() });
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  const searchActive = Boolean(q.trim() || category || tags.length || reviewOnly);

  return (
    <section>
      <Typography variant='h1' className='sr-only'>
        {t('home.heading')}
      </Typography>
      <Message kind='success'>{message}</Message>

      <form className='search-area' role='search' onSubmit={searchNow}>
        <Box component='label' htmlFor='search' className='search-heading'>
          {t('home.searchHeading')}
        </Box>
        <TextField
          id='search'
          type='search'
          fullWidth
          value={inputText}
          onChange={handleInputChange}
          placeholder={t('home.searchPlaceholder')}
          autoComplete='off'
          autoFocus
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position='start' sx={{ color: 'var(--text-muted)', ml: '0.3rem', mr: '0.85rem' }}>
                  <Search aria-hidden='true' size={22} />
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

        <Stack direction='row' className='chips' role='group' aria-label={t('home.filterLabel')}>
          {['', ...categories.map((c) => c.name)].map((k) => {
            const Icon = k ? categoryStyle(k, categories).Icon : LayoutGrid;
            return (
              <Chip
                key={k || 'all'}
                icon={<Icon aria-hidden='true' size={16} />}
                label={k || t('home.all')}
                variant={category === k ? 'filled' : 'outlined'}
                color={category === k ? 'primary' : 'default'}
                aria-pressed={category === k}
                onClick={() => updateUrl({ category: k })}
              />
            );
          })}
          <Box component='span' className='chips-divider' aria-hidden='true' />
          <Chip
            icon={<Flag aria-hidden='true' size={16} />}
            label={reviewCount ? `${t('review.badge')} (${reviewCount})` : t('review.badge')}
            variant={reviewOnly ? 'filled' : 'outlined'}
            color={reviewOnly ? 'warning' : 'default'}
            aria-pressed={reviewOnly}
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
};

export default Home;
