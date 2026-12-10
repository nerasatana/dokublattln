import { useEffect, useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import IconButton from '@mui/material/IconButton';
import { StyledHitBar, StyledHitCount, StyledHitSpacer } from './StyledHitNavigator.tsx';

// Floating bar on the detail page: counts the <mark> elements inside `containerRef` and jumps
// between them, so every highlighted part works without knowing about it.

const visibleMarks = (root: HTMLElement): HTMLElement[] => {
  return [...root.querySelectorAll('mark')].filter((m) => m.getClientRects().length > 0);
};

interface HitNavigatorProps {
  containerRef: RefObject<HTMLElement | null>;
  searchText: string;
}

const HitNavigator = ({ containerRef, searchText }: HitNavigatorProps) => {
  const { t } = useTranslation();
  const [marks, setMarks] = useState<HTMLElement[]>([]);
  const [current, setCurrent] = useState(-1);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const collect = () =>
      setMarks((old) => {
        const found = visibleMarks(root);
        return found.length === old.length && found.every((m, i) => m === old[i]) ? old : found;
      });
    collect();
    const observer = new MutationObserver(collect);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [containerRef]);

  useEffect(() => setCurrent(-1), [marks]);

  useEffect(() => {
    marks.forEach((m, i) => m.classList.toggle('mark-current', i === current));
  }, [marks, current]);

  if (closed || marks.length === 0) return null;

  const go = (step: number) => {
    const next = current < 0 ? (step > 0 ? 0 : marks.length - 1) : (current + step + marks.length) % marks.length;
    setCurrent(next);
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    marks[next]?.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
  };

  const count = marks.length;
  return (
    <>
      <StyledHitSpacer aria-hidden='true' />
      <StyledHitBar component='nav' aria-label={t('hits.label')} elevation={6}>
        <Search aria-hidden='true' size={16} />
        <StyledHitCount component='span' role='status' title={t('hits.searchedFor', { text: searchText })}>
          {current < 0 ? t('hits.count', { count }) : t('hits.position', { current: current + 1, count })}
        </StyledHitCount>
        <IconButton onClick={() => go(-1)} aria-label={t('hits.previous')} title={t('hits.previous')}>
          <ChevronUp aria-hidden='true' size={18} />
        </IconButton>
        <IconButton onClick={() => go(1)} aria-label={t('hits.next')} title={t('hits.next')}>
          <ChevronDown aria-hidden='true' size={18} />
        </IconButton>
        <IconButton onClick={() => setClosed(true)} aria-label={t('hits.close')} title={t('hits.closeShort')}>
          <X aria-hidden='true' size={16} />
        </IconButton>
      </StyledHitBar>
    </>
  );
};

export default HitNavigator;
