import { useEffect, useState } from 'react';
import { ExternalLink, Files } from 'lucide-react';
import { searchSimilar } from '../api.js';
import { CategoryLabel } from '../categoryStyle.jsx';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';

const DEBOUNCE_MS = 600;

export default function SimilarEntries({ title, tags, text }) {
  const [results, setResults] = useState([]);

  useEffect(() => {
    let stale = false;
    const timer = setTimeout(() => {
      searchSimilar({ title, tags, text: text.slice(0, 20_000) })
        .then((r) => !stale && setResults(r))
        .catch(() => !stale && setResults([]));
    }, DEBOUNCE_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [title, tags, text]);

  const heading =
    results.length === 1
      ? 'Ein ähnlicher Eintrag ist schon vorhanden'
      : `${results.length} ähnliche Einträge sind schon vorhanden`;

  return (
    <>
      {/* Always present so screen readers reliably announce new results */}
      <Typography className="sr-only" role="status">
        {results.length > 0 ? `${heading}. Hinweis vor dem Speichern-Knopf.` : ''}
      </Typography>

      {results.length > 0 && (
        <section className="similar" aria-labelledby="similar-title">
          <Typography id="similar-title" className="similar-title">
            <Files aria-hidden="true" size={18} />
            {heading}
          </Typography>
          <Typography className="similar-help">
            Bitte kurz prüfen, ob es den Eintrag schon gibt. Speichern ist trotzdem möglich.
          </Typography>
          <List className="similar-list">
            {results.map((e) => (
              <ListItem key={e.id}>
                <Link href={`/entry/${e.id}`} target="_blank" rel="noreferrer" className="similar-link">
                  <Box component="span" className="similar-head">
                    <CategoryLabel name={e.category} />
                    <Box component="span" className="similar-name">
                      {e.title}
                    </Box>
                    <ExternalLink aria-hidden="true" size={15} />
                    <Box component="span" className="sr-only">
                      {' '}
                      (öffnet in neuem Tab)
                    </Box>
                  </Box>
                  <Box component="span" className="similar-shared">
                    Gemeinsame Begriffe: {e.shared.slice(0, 6).join(', ')}
                  </Box>
                </Link>
              </ListItem>
            ))}
          </List>
        </section>
      )}
    </>
  );
}
