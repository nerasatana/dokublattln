import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { search } from '../api.js';
import Message from './Message.jsx';
import ResultCard from './ResultCard.jsx';
import ViewToggle from './ViewToggle.jsx';
import { useViewPreference } from '../viewPreference.js';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

export default function SearchResults({ q, category, tags, reviewOnly }) {
  const tagKey = JSON.stringify(tags);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const location = useLocation();
  const view = useViewPreference('entry');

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
    // tagKey stands for tags (a new array on every render would restart the search endlessly)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, category, tagKey, reviewOnly]);

  if (error) return <Message>{error}</Message>;
  if (!result) return null;

  const { results, truncated, corrected } = result;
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
      <Stack direction="row" className="results-head">
        <Typography className="result-count" role="status">
          {corrected && (
            <Box component="span" className="correction-note">
              Keine Treffer für „{q}“ – gesucht wurde stattdessen nach der ähnlichen Schreibweise.
            </Box>
          )}{' '}
          {resultsText(results.length, truncated, searched, category, tags, reviewOnly)}
        </Typography>
        {results.length > 0 && <ViewToggle page="entry" />}
      </Stack>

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
        <List className={view === 'list' ? 'cards list-view' : 'cards'}>
          {results.map((e) => (
            <ResultCard
              key={e.id}
              entry={e}
              view={view}
              searchText={searched}
              activeTags={tags}
              linkState={linkState}
            />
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

export function resultsText(count, truncated, q, category, tags, reviewOnly) {
  if (reviewOnly && !q && !category && !tags.length) {
    if (count === 0) return 'Zurzeit ist nichts zur Kontrolle markiert.';
    return `${count} ${count === 1 ? 'Eintrag ist' : 'Einträge sind'} zur Kontrolle markiert`;
  }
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
