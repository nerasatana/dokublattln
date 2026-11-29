import { useId, useRef } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import AppDialog from './AppDialog.jsx';
import ButtonRow from './ButtonRow.jsx';
import SecondaryButton from './SecondaryButton.jsx';

// Confirmation dialog (instead of window.confirm). Focus deliberately starts on "Abbrechen"
// (configurable via initialFocus) so an accidental Enter deletes nothing.
// tone: 'danger' (default, red confirm button) or 'primary'.
export default function ConfirmDialog({
  isOpen,
  title,
  Icon,
  children,
  confirmText,
  cancelText = 'Abbrechen',
  busy = false,
  tone = 'danger',
  initialFocus,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null);
  const id = useId();

  return (
    <AppDialog
      open={isOpen}
      busy={busy}
      onClose={onCancel}
      initialFocusRef={initialFocus ?? cancelRef}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      fullWidth
    >
      <Box className="confirm-body">
        <Stack direction="row" className="confirm-head">
          {Icon && (
            <span className="confirm-icon" aria-hidden="true">
              <Icon size={22} />
            </span>
          )}
          <Typography variant="h2" id={`${id}-title`}>
            {title}
          </Typography>
        </Stack>

        <Box id={`${id}-text`} className="confirm-text">
          {children}
        </Box>

        <ButtonRow className="confirm-buttons">
          <SecondaryButton ref={cancelRef} onClick={onCancel} disabled={busy}>
            {cancelText}
          </SecondaryButton>
          <Button
            variant="contained"
            color={tone === 'danger' ? 'error' : 'primary'}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Wird ausgeführt …' : confirmText}
          </Button>
        </ButtonRow>
      </Box>
    </AppDialog>
  );
}
