import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArchiveRestore, FileQuestionMark, Trash2 } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { loadTrash, restoreFromTrash } from '../api.js';
import { formatDate } from '../helpers.js';
import LostCard, { Code, SwayingLeaf } from './LostCard.jsx';
import Loading from './Loading.jsx';
import Message from './Message.jsx';
import SecondaryButton from './SecondaryButton.jsx';

// Shown by the detail and edit page when the entry does not exist (404, or an invalid ID).
// If it lies in the trash, it says so and offers to restore it right here.

/** Status codes that mean "this entry isn't there" – everything else stays a normal error message */
export const isMissingEntryError = (err) => err?.status === 404 || err?.status === 400;

// The leaf with a small round badge (question mark or trash can) at its lower right
function LeafWithBadge({ Icon }) {
  return (
    <Box component="span" sx={{ position: 'relative', display: 'inline-flex' }}>
      <SwayingLeaf />
      <Box
        component="span"
        sx={{
          position: 'absolute',
          right: '-0.12em',
          bottom: '0.02em',
          display: 'grid',
          placeItems: 'center',
          width: '0.42em',
          height: '0.42em',
          borderRadius: '50%',
          background: 'var(--surface)',
          border: '3px solid var(--primary)',
          color: 'var(--primary)',
          '& svg': { width: '0.24em', height: '0.24em' },
        }}
      >
        <Icon strokeWidth={2.5} />
      </Box>
    </Box>
  );
}

export default function MissingEntry({ id, onRestored }) {
  // undefined = still checking the trash, null = not there, otherwise the trash entry
  const [trashed, setTrashed] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setTrashed(undefined);
    loadTrash()
      .then((t) => !cancelled && setTrashed(t.entries.find((e) => e.id === id) ?? null))
      .catch(() => !cancelled && setTrashed(null)); // the trash is only a hint – without it, "not found" still holds
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleRestore() {
    setBusy(true);
    setError('');
    try {
      await restoreFromTrash(id);
      onRestored();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (trashed === undefined) return <Loading delay={200}>Eintrag wird gesucht …</Loading>;

  if (trashed) {
    const card = (
      <LostCard
        illustration={<LeafWithBadge Icon={Trash2} />}
        title="Dieser Eintrag liegt im Papierkorb"
        search={false}
        actions={
          <>
            <Button
              variant="contained"
              onClick={handleRestore}
              disabled={busy}
              startIcon={<ArchiveRestore aria-hidden="true" size={18} />}
            >
              {busy ? 'Wird wiederhergestellt …' : 'Wiederherstellen'}
            </Button>
            <SecondaryButton component={Link} to="/trash" startIcon={<Trash2 aria-hidden="true" size={18} />}>
              Zum Papierkorb
            </SecondaryButton>
          </>
        }
      >
        <strong>„{trashed.title}“</strong> wurde {trashed.deletedAt ? `am ${formatDate(trashed.deletedAt)} ` : ''}
        gelöscht. Wiederhergestellt ist er sofort wieder in der Suche – mit allen Fotos und Anhängen.
      </LostCard>
    );
    return error ? (
      <>
        <Box sx={{ maxWidth: '36rem', mx: 'auto' }}>
          <Message>{error}</Message>
        </Box>
        {card}
      </>
    ) : (
      card
    );
  }

  return (
    <LostCard illustration={<LeafWithBadge Icon={FileQuestionMark} />} title="Diesen Eintrag gibt es nicht">
      Unter <Code>{id}</Code> ist kein Eintrag gespeichert. Vielleicht wurde er endgültig gelöscht oder der Link ist
      unvollständig.
    </LostCard>
  );
}
