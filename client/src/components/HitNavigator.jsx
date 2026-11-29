import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

// Floating bar on the detail page when coming from a search: how many hits the entry shows, and ↑ / ↓ to jump
// from one to the next – helpful in long texts. The current hit gets the class "mark-current" (styles.css).
// It finds the hits as <mark> elements inside `containerRef`, so it works for every highlighted part
// (title, tags, description, Markdown text, attachment and link names) without them knowing about it.

const BAR_SX = {
  position: 'fixed',
  bottom: '1rem',
  left: '50%',
  transform: 'translateX(-50%)',
  zIndex: 15, // above the content, below the sticky header's menus
  display: 'flex',
  alignItems: 'center',
  gap: '0.25rem',
  maxWidth: 'calc(100vw - 2rem)',
  py: '0.3rem',
  pl: '0.9rem',
  pr: '0.35rem',
  border: '1px solid var(--border-strong)',
  borderRadius: 999,
  background: 'var(--surface)',
  color: 'var(--text)',
  boxShadow: '0 8px 24px -6px rgb(15 23 42 / 0.3)',
  '@media print': { display: 'none' },
};

function visibleMarks(root) {
  return [...root.querySelectorAll('mark')].filter((m) => !m.closest('.print-only') && m.getClientRects().length > 0);
}

export default function HitNavigator({ containerRef, searchText }) {
  const [marks, setMarks] = useState([]);
  const [current, setCurrent] = useState(-1);
  const [closed, setClosed] = useState(false);

  // Collect the hits – again whenever the content changes (other entry while paging, edited links …)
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

  // Other hits (e.g. next entry) → start again before the first one
  useEffect(() => setCurrent(-1), [marks]);

  useEffect(() => {
    marks.forEach((m, i) => m.classList.toggle('mark-current', i === current));
  }, [marks, current]);

  if (closed || marks.length === 0) return null;

  function go(step) {
    const next = current < 0 ? (step > 0 ? 0 : marks.length - 1) : (current + step + marks.length) % marks.length;
    setCurrent(next);
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    marks[next].scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
  }

  const count = marks.length;
  return (
    <>
      {/* Room at the end of the page, so the bar doesn't cover the last lines */}
      <Box aria-hidden="true" sx={{ height: '4rem', '@media print': { display: 'none' } }} />
      <Paper component="nav" aria-label="Suchtreffer in diesem Eintrag" elevation={0} sx={BAR_SX}>
        <Search aria-hidden="true" size={16} style={{ flex: 'none', color: 'var(--text-muted)' }} />
        <Typography
          component="span"
          role="status"
          sx={{
            m: 0,
            px: '0.35rem',
            fontSize: '0.92rem',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
          }}
          title={`Gesucht: „${searchText}“`}
        >
          {current < 0 ? `${count} Treffer` : `Treffer ${current + 1} von ${count}`}
        </Typography>
        <IconButton onClick={() => go(-1)} aria-label="Vorheriger Treffer" title="Vorheriger Treffer">
          <ChevronUp aria-hidden="true" size={18} />
        </IconButton>
        <IconButton onClick={() => go(1)} aria-label="Nächster Treffer" title="Nächster Treffer">
          <ChevronDown aria-hidden="true" size={18} />
        </IconButton>
        <IconButton onClick={() => setClosed(true)} aria-label="Trefferleiste schließen" title="Leiste schließen">
          <X aria-hidden="true" size={16} />
        </IconButton>
      </Paper>
    </>
  );
}
