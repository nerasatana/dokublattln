import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ExternalLink, Files } from 'lucide-react';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import { searchSimilar } from '../api.ts';
import type { SimilarEntry } from '#shared/types.ts';
import { CategoryLabel } from '../categoryStyle.tsx';

const DEBOUNCE_MS = 600;

const SimilarEntries = ({ title, tags, text }: { title: string; tags: string; text: string }) => {
  const { t } = useTranslation();
  const [results, setResults] = useState<SimilarEntry[]>([]);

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

  const heading = t('similar.heading', { count: results.length });

  return (
    <>
      {/* Always present so screen readers reliably announce new results */}
      <Typography className='sr-only' role='status'>
        {results.length > 0 ? t('similar.announce', { heading }) : ''}
      </Typography>

      {results.length > 0 && (
        <section className='similar' aria-labelledby='similar-title'>
          <Typography id='similar-title' className='similar-title'>
            <Files aria-hidden='true' size={18} />
            {heading}
          </Typography>
          <Typography className='similar-help'>{t('similar.help')}</Typography>
          <List className='similar-list'>
            {results.map((e) => (
              <ListItem key={e.id}>
                <Link href={`/entry/${e.id}`} target='_blank' rel='noreferrer' className='similar-link'>
                  <Box component='span' className='similar-head'>
                    <CategoryLabel name={e.category} />
                    <Box component='span' className='similar-name'>
                      {e.title}
                    </Box>
                    <ExternalLink aria-hidden='true' size={15} />
                    <Box component='span' className='sr-only'>
                      {' '}
                      {t('common.opensInNewTab')}
                    </Box>
                  </Box>
                  <Box component='span' className='similar-shared'>
                    {t('similar.shared', { words: e.shared.slice(0, 6).join(', ') })}
                  </Box>
                </Link>
              </ListItem>
            ))}
          </List>
        </section>
      )}
    </>
  );
};

export default SimilarEntries;
