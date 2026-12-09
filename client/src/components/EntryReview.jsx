import { useRef, useState } from 'react';
import { CheckCheck, Flag, FlagOff, Pencil } from 'lucide-react';
import { clearReview, completeReview, flagForReview } from '../api.js';
import { formatDate } from '../helpers.js';
import ButtonRow from './ButtonRow.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import SecondaryButton from './SecondaryButton.jsx';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

/**
 * "Zur Kontrolle markieren" on the detail page: returns the action that opens the dialog,
 * the notice shown while an entry is flagged, and the dialog itself.
 */
export function useEntryReview({ entry, setEntry, setError, setSuccess }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const noteRef = useRef(null);
  const id = entry?.id;

  function openFlagDialog() {
    setNote(entry.review?.note ?? '');
    setDialogOpen(true);
  }

  async function handleFlag() {
    setBusy(true);
    try {
      const updated = await flagForReview(id, note);
      setSuccess(entry.review ? 'Hinweis geändert.' : 'Eintrag ist jetzt zur Kontrolle markiert.');
      setEntry(updated);
      setDialogOpen(false);
    } catch (err) {
      setError(err.message);
      setDialogOpen(false);
    } finally {
      setBusy(false);
    }
  }

  async function handleReviewDone(unflagOnly = false) {
    setBusy(true);
    setError('');
    try {
      setEntry(await (unflagOnly ? clearReview(id) : completeReview(id)));
      setSuccess(unflagOnly ? 'Markierung aufgehoben.' : 'Kontrolle erledigt – die Markierung wurde entfernt.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const notice = entry?.review && (
    <section className="review-notice" aria-labelledby="review-title">
      <Box className="review-content">
        <Typography variant="h2" id="review-title" className="review-title">
          <Flag aria-hidden="true" size={18} />
          Zur Kontrolle markiert
          {entry.review.flaggedAt && (
            <Box component="span" className="review-date">
              seit {formatDate(entry.review.flaggedAt)}
            </Box>
          )}
        </Typography>
        <Typography className="review-text">
          {entry.review.note || 'Bitte prüfen, ob die Angaben in diesem Eintrag noch stimmen.'}
        </Typography>
      </Box>
      <ButtonRow>
        <Button
          variant="contained"
          size="small"
          startIcon={<CheckCheck aria-hidden="true" size={16} />}
          onClick={() => handleReviewDone()}
          loading={busy}
        >
          Kontrolle erledigt
        </Button>
        <SecondaryButton
          size="small"
          startIcon={<Pencil aria-hidden="true" size={14} />}
          onClick={openFlagDialog}
          disabled={busy}
        >
          Hinweis ändern
        </SecondaryButton>
        <SecondaryButton
          size="small"
          startIcon={<FlagOff aria-hidden="true" size={14} />}
          onClick={() => handleReviewDone(true)}
          disabled={busy}
          title="Markierung entfernen, ohne den Eintrag als kontrolliert zu vermerken"
        >
          Markierung aufheben
        </SecondaryButton>
      </ButtonRow>
    </section>
  );

  const dialog = entry && (
    <ConfirmDialog
      isOpen={dialogOpen}
      title={entry.review ? 'Hinweis zur Kontrolle ändern' : 'Zur Kontrolle markieren'}
      Icon={Flag}
      confirmText={entry.review ? 'Hinweis speichern' : 'Markieren'}
      tone="primary"
      initialFocus={noteRef}
      busy={busy}
      onConfirm={handleFlag}
      onCancel={() => setDialogOpen(false)}
    >
      <Typography>
        Der Eintrag wird für alle sichtbar als <strong>„Zu kontrollieren“</strong> gekennzeichnet und lässt sich auf der
        Startseite herausfiltern. Wer ihn geprüft hat, klickt auf „Kontrolle erledigt“.
      </Typography>
      <TextField
        id="review-notice"
        label="Was soll geprüft werden? (optional)"
        inputRef={noteRef}
        multiline
        minRows={3}
        fullWidth
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="z. B. Telefonnummer noch aktuell?"
        slotProps={{ htmlInput: { maxLength: 500 } }}
        sx={{ mt: 1 }}
      />
    </ConfirmDialog>
  );

  return { openFlagDialog, notice, dialog };
}
