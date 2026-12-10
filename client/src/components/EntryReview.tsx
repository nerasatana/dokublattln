import { useRef, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { CheckCheck, Flag, FlagOff, Pencil } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { clearReview, completeReview, flagForReview } from '../api.ts';
import { errorMessage, formatDate } from '../helpers.ts';
import ButtonRow from './ButtonRow.tsx';
import ConfirmDialog from './ConfirmDialog.tsx';
import type { Entry } from '#shared/types.ts';

interface EntryReviewOptions {
  entry: Entry | null;
  setEntry: (entry: Entry) => void;
  setError: (message: string) => void;
  setSuccess: (message: string) => void;
}

/**
 * "Flag for review" on the detail page: returns the action that opens the dialog,
 * the notice shown while an entry is flagged, and the dialog itself.
 */
export const useEntryReview = ({ entry, setEntry, setError, setSuccess }: EntryReviewOptions) => {
  const { t } = useTranslation();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const noteRef = useRef<HTMLInputElement>(null);
  const id = entry?.id ?? '';

  const openFlagDialog = () => {
    setNote(entry?.review?.note ?? '');
    setDialogOpen(true);
  };

  const handleFlag = async () => {
    setBusy(true);
    try {
      const updated = await flagForReview(id, note);
      setSuccess(entry?.review ? t('review.noteChanged') : t('review.flagged'));
      setEntry(updated);
      setDialogOpen(false);
    } catch (err) {
      setError(errorMessage(err));
      setDialogOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handleReviewDone = async (unflagOnly = false) => {
    setBusy(true);
    setError('');
    try {
      setEntry(await (unflagOnly ? clearReview(id) : completeReview(id)));
      setSuccess(unflagOnly ? t('review.unflagged') : t('review.done'));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const notice = entry?.review && (
    <section className='review-notice' aria-labelledby='review-title'>
      <Box className='review-content'>
        <Typography variant='h2' id='review-title' className='review-title'>
          <Flag aria-hidden='true' size={18} />
          {t('review.noticeTitle')}
          {entry.review.flaggedAt && (
            <Box component='span' className='review-date'>
              {t('review.since', { date: formatDate(entry.review.flaggedAt) })}
            </Box>
          )}
        </Typography>
        <Typography className='review-text'>{entry.review.note || t('review.defaultNote')}</Typography>
      </Box>
      <ButtonRow>
        <Button
          variant='contained'
          size='small'
          startIcon={<CheckCheck aria-hidden='true' size={16} />}
          onClick={() => handleReviewDone()}
          loading={busy}
        >
          {t('review.markDone')}
        </Button>
        <Button
          variant='outlined'
          color='inherit'
          size='small'
          startIcon={<Pencil aria-hidden='true' size={14} />}
          onClick={openFlagDialog}
          disabled={busy}
        >
          {t('review.editNote')}
        </Button>
        <Button
          variant='outlined'
          color='inherit'
          size='small'
          startIcon={<FlagOff aria-hidden='true' size={14} />}
          onClick={() => handleReviewDone(true)}
          disabled={busy}
          title={t('review.unflagHint')}
        >
          {t('review.unflag')}
        </Button>
      </ButtonRow>
    </section>
  );

  const dialog = entry && (
    <ConfirmDialog
      isOpen={dialogOpen}
      title={entry.review ? t('review.editTitle') : t('review.flag')}
      Icon={Flag}
      confirmText={entry.review ? t('review.saveNote') : t('review.flagShort')}
      tone='primary'
      initialFocus={noteRef}
      busy={busy}
      onConfirm={handleFlag}
      onCancel={() => setDialogOpen(false)}
    >
      <Typography>
        <Trans i18nKey='review.explain' components={{ strong: <strong /> }} />
      </Typography>
      <TextField
        id='review-notice'
        label={t('review.noteLabel')}
        inputRef={noteRef}
        multiline
        minRows={3}
        fullWidth
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder={t('review.notePlaceholder')}
        slotProps={{ htmlInput: { maxLength: 500 } }}
        sx={{ mt: 1 }}
      />
    </ConfirmDialog>
  );

  return { openFlagDialog, notice, dialog };
};
