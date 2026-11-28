import { useId, useRef } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// Confirmation dialog (instead of window.confirm), built on MUI's Dialog. Focus deliberately starts on
// "Abbrechen" (configurable via initialFocus) so an accidental Enter deletes nothing.
// tone: 'danger' (default, red confirm button) or 'primary'.
export default function ConfirmDialog({
  isOpen,
  title,
  Icon,
  children,
  confirmText,
  busy = false,
  tone = 'danger',
  initialFocus,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null);
  const id = useId();

  return (
    <Dialog
      open={Boolean(isOpen)}
      onClose={() => {
        if (!busy) onCancel();
      }}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      fullWidth
      maxWidth="sm"
      // Focus the chosen element once the dialog is visible (MUI would otherwise focus the dialog itself)
      disableAutoFocus
      slotProps={{ transition: { onEntered: () => (initialFocus ?? cancelRef).current?.focus() } }}
    >
      <Box className="confirm-body">
        <Stack direction="row" className="confirm-head">
          {Icon && (
            <span className="confirm-icon" aria-hidden="true">
              <Icon size={22} />
            </span>
          )}
          <Typography variant="h2" id={`${id}-title`}>{title}</Typography>
        </Stack>

        <Box id={`${id}-text`} className="confirm-text">
          {children}
        </Box>

        <Stack direction="row" className="button-row confirm-buttons">
          <Button ref={cancelRef} variant="outlined" color="inherit" onClick={onCancel} disabled={busy}>
            Abbrechen
          </Button>
          <Button variant="contained" color={tone === 'danger' ? 'error' : 'primary'} onClick={onConfirm} disabled={busy}>
            {busy ? 'Wird ausgeführt …' : confirmText}
          </Button>
        </Stack>
      </Box>
    </Dialog>
  );
}
