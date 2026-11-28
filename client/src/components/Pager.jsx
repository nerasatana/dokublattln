import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { loadNeighbors } from '../api.js';

// From a search: through the passed result list (location.state.pager, see Home.jsx).
// Otherwise through all entries in the start page's order (neighbors from the server). Arrow keys ← / → too.

export function usePager(id, searchText) {
  const location = useLocation();
  const navigate = useNavigate();
  const pager = location.state?.pager; // { list: [{id, title}], returnTo }
  const index = pager?.list?.findIndex((e) => e.id === id) ?? -1;
  const [fromServer, setFromServer] = useState(null);
  const homePage = location.state?.homePage; // start-page list this entry was opened from (keeps its order)
  const sort = new URLSearchParams(homePage?.split('?')[1] ?? '').get('sort') === 'oldest' ? 'oldest' : 'newest';

  useEffect(() => {
    if (index >= 0) return;
    let cancelled = false;
    setFromServer(null);
    loadNeighbors(id, sort)
      .then((n) => !cancelled && setFromServer(n))
      .catch(() => {}); // paging is only an extra – an error must not break the page
    return () => {
      cancelled = true;
    };
  }, [id, index, sort]);

  let info = null;
  if (index >= 0) {
    const list = pager.list;
    info = {
      previous: list[index - 1] ?? null,
      next: list[index + 1] ?? null,
      position: index + 1,
      total: list.length,
      source: 'in den Suchergebnissen',
    };
  } else if (fromServer?.position) {
    info = { ...fromServer, source: `aller Einträge, ${sort === 'oldest' ? 'älteste' : 'neueste'} zuerst` };
  }

  const target = (entry) => ({
    pathname: `/entry/${entry.id}`,
    search: searchText ? `?q=${encodeURIComponent(searchText)}` : '',
  });
  const state = index >= 0 ? { pager } : homePage ? { homePage } : null;

  useEffect(() => {
    if (!info) return;
    function handleKey(event) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const neighbor = event.key === 'ArrowLeft' ? info.previous : event.key === 'ArrowRight' ? info.next : null;
      if (!neighbor) return;
      if (event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      // Not while a dialog is open (the photo view uses ← / → itself) or the key was already handled
      if (event.defaultPrevented || document.querySelector('dialog[open], .MuiDialog-root')) return;
      event.preventDefault();
      navigate(target(neighbor), { state });
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  return info && { ...info, target, state };
}

export function PagerBar({ info }) {
  if (!info || info.total < 2) return null;
  return (
    <nav className="pager" aria-label="Zwischen Einträgen wechseln">
      <NeighborLink info={info} entry={info.previous} direction="back" />
      <span className="pager-position" title={`Eintrag ${info.position} von ${info.total} ${info.source}`}>
        {info.position} von {info.total}
        <span className="sr-only"> {info.source}</span>
      </span>
      <NeighborLink info={info} entry={info.next} direction="next" />
    </nav>
  );
}

/** Neighbor titles at the bottom so you don't have to scroll up after reading */
export function PagerBottom({ info }) {
  if (!info || (!info.previous && !info.next)) return null;
  return (
    <nav className="pager-bottom" aria-label="Zwischen Einträgen wechseln (unten)">
      {info.previous ? (
        <Link to={info.target(info.previous)} state={info.state} className="pager-card">
          <span className="pager-direction">
            <ChevronLeft aria-hidden="true" size={16} />
            Vorheriger Eintrag
          </span>
          <span className="pager-title">{info.previous.title}</span>
        </Link>
      ) : (
        <span className="pager-empty" />
      )}
      {info.next && (
        <Link to={info.target(info.next)} state={info.state} className="pager-card pager-card-next">
          <span className="pager-direction">
            Nächster Eintrag
            <ChevronRight aria-hidden="true" size={16} />
          </span>
          <span className="pager-title">{info.next.title}</span>
        </Link>
      )}
    </nav>
  );
}

function NeighborLink({ info, entry, direction }) {
  const backLink = direction === 'back';
  const Icon = backLink ? ChevronLeft : ChevronRight;
  const text = backLink ? 'Vorheriger' : 'Nächster';
  const content = (
    <>
      {backLink && <Icon aria-hidden="true" size={18} />}
      <span className="pager-text">{text}</span>
      {!backLink && <Icon aria-hidden="true" size={18} />}
    </>
  );

  // At the end of the list: visible but disabled – so the bar doesn't jump
  if (!entry) {
    return (
      <span className="btn btn-secondary btn-small pager-button" aria-disabled="true">
        {content}
      </span>
    );
  }
  return (
    <Link
      to={info.target(entry)}
      state={info.state}
      className="btn btn-secondary btn-small pager-button"
      aria-label={`${text} Eintrag: ${entry.title}`}
      title={`${entry.title} (Pfeiltaste ${backLink ? '←' : '→'})`}
      aria-keyshortcuts={backLink ? 'ArrowLeft' : 'ArrowRight'}
    >
      {content}
    </Link>
  );
}
