import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { loadNeighbors } from '../api.ts';
import type { EntryRef, Neighbors } from '#shared/types.ts';

// From a search: through the passed result list (location.state.pager); otherwise through all
// entries in the start page's order. Arrow keys ← / → too.

/** Navigation state: the result list it came from, or the start page (with its sort order). */
export interface PagerState {
  pager?: { list: EntryRef[]; returnTo?: string };
  homePage?: string;
}

interface PagerPosition {
  previous: EntryRef | null;
  next: EntryRef | null;
  position: number;
  total: number;
  source: string;
}

export type PagerInfo = PagerPosition & {
  target: (entry: EntryRef) => { pathname: string; search: string };
  state: PagerState | null;
};

export const usePager = (id: string, searchText: string): PagerInfo | null => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const locationState = location.state as PagerState | null;
  const pager = locationState?.pager;
  const index = pager?.list?.findIndex((e) => e.id === id) ?? -1;
  const [fromServer, setFromServer] = useState<Neighbors | null>(null);
  const homePage = locationState?.homePage;
  const sort = new URLSearchParams(homePage?.split('?')[1] ?? '').get('sort') === 'oldest' ? 'oldest' : 'newest';

  useEffect(() => {
    if (index >= 0) return;
    let cancelled = false;
    setFromServer(null);
    loadNeighbors(id, sort)
      .then((n) => !cancelled && setFromServer(n))
      .catch(() => {}); // paging is only an extra
    return () => {
      cancelled = true;
    };
  }, [id, index, sort]);

  let info: PagerPosition | null = null;
  if (pager && index >= 0) {
    const list = pager.list;
    info = {
      previous: list[index - 1] ?? null,
      next: list[index + 1] ?? null,
      position: index + 1,
      total: list.length,
      source: t('pager.inResults'),
    };
  } else if (fromServer?.position) {
    info = {
      ...fromServer,
      position: fromServer.position,
      source: t(sort === 'oldest' ? 'pager.allOldest' : 'pager.allNewest'),
    };
  }

  const target = (entry: EntryRef) => ({
    pathname: `/entry/${entry.id}`,
    search: searchText ? `?q=${encodeURIComponent(searchText)}` : '',
  });
  const state: PagerState | null = index >= 0 ? { pager } : homePage ? { homePage } : null;

  useEffect(() => {
    if (!info) return;
    const { previous, next } = info;
    const handleKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const neighbor = event.key === 'ArrowLeft' ? previous : event.key === 'ArrowRight' ? next : null;
      if (!neighbor) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"]'))
        return;
      // Not while a dialog is open (the photo view uses ← / → itself)
      if (event.defaultPrevented || document.querySelector('dialog[open], .MuiDialog-root')) return;
      event.preventDefault();
      navigate(target(neighbor), { state });
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  return info && { ...info, target, state };
};

export const PagerBar = ({ info }: { info: PagerInfo | null }) => {
  const { t } = useTranslation();
  if (!info || info.total < 2) return null;
  return (
    <nav className='pager' aria-label={t('pager.label')}>
      <NeighborLink info={info} entry={info.previous} direction='back' />
      <Box
        component='span'
        className='pager-position'
        title={t('pager.positionTitle', { position: info.position, total: info.total, source: info.source })}
      >
        {t('pager.position', { position: info.position, total: info.total })}
        <Box component='span' className='sr-only'>
          {' '}
          {info.source}
        </Box>
      </Box>
      <NeighborLink info={info} entry={info.next} direction='next' />
    </nav>
  );
};

export const PagerBottom = ({ info }: { info: PagerInfo | null }) => {
  const { t } = useTranslation();
  if (!info || (!info.previous && !info.next)) return null;
  return (
    <nav className='pager-bottom' aria-label={t('pager.labelBottom')}>
      {info.previous ? (
        <Link to={info.target(info.previous)} state={info.state} className='pager-card'>
          <Box component='span' className='pager-direction'>
            <ChevronLeft aria-hidden='true' size={16} />
            {t('pager.previousEntry')}
          </Box>
          <Box component='span' className='pager-title'>
            {info.previous.title}
          </Box>
        </Link>
      ) : (
        <Box component='span' className='pager-empty' />
      )}
      {info.next && (
        <Link to={info.target(info.next)} state={info.state} className='pager-card pager-card-next'>
          <Box component='span' className='pager-direction'>
            {t('pager.nextEntry')}
            <ChevronRight aria-hidden='true' size={16} />
          </Box>
          <Box component='span' className='pager-title'>
            {info.next.title}
          </Box>
        </Link>
      )}
    </nav>
  );
};

interface NeighborLinkProps {
  info: PagerInfo;
  entry: EntryRef | null;
  direction: 'back' | 'next';
}

const NeighborLink = ({ info, entry, direction }: NeighborLinkProps) => {
  const { t } = useTranslation();
  const backLink = direction === 'back';
  const Icon = backLink ? ChevronLeft : ChevronRight;
  const text = backLink ? t('pager.previous') : t('pager.next');
  const content = (
    <>
      {backLink && <Icon aria-hidden='true' size={18} />}
      <Box component='span' className='pager-text'>
        {text}
      </Box>
      {!backLink && <Icon aria-hidden='true' size={18} />}
    </>
  );

  const sx = {
    gap: '0.45rem',
    '&.Mui-disabled': { opacity: 0.45, color: 'var(--text)', borderColor: 'var(--border-strong)' },
  };

  // At the end of the list: visible but disabled – so the bar doesn't jump
  if (!entry) {
    return (
      <Button variant='outlined' color='inherit' size='small' className='pager-button' disabled sx={sx}>
        {content}
      </Button>
    );
  }
  return (
    <Button
      variant='outlined'
      color='inherit'
      component={Link}
      to={info.target(entry)}
      state={info.state}
      size='small'
      className='pager-button'
      aria-label={t(backLink ? 'pager.previousLabel' : 'pager.nextLabel', { title: entry.title })}
      title={t('pager.arrowKey', { title: entry.title, key: backLink ? '←' : '→' })}
      aria-keyshortcuts={backLink ? 'ArrowLeft' : 'ArrowRight'}
      sx={sx}
    >
      {content}
    </Button>
  );
};
