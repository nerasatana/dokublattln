import { useId, useRef, type ReactNode, type RefObject } from 'react';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import AppDialog from './AppDialog.tsx';
import ButtonRow from './ButtonRow.tsx';
import SecondaryButton from './SecondaryButton.tsx';

// Focus deliberately starts on "Cancel" (configurable via initialFocus),
// so an accidental Enter deletes nothing.
interface ConfirmDialogProps {
  isOpen: boolean;
  title: ReactNode;
  Icon?: LucideIcon;
  children?: ReactNode;
  confirmText: ReactNode;
  cancelText?: ReactNode;
  busy?: boolean;
  tone?: 'danger' | 'primary';
  initialFocus?: RefObject<HTMLElement | null>;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  isOpen,
  title,
  Icon,
  children,
  confirmText,
  cancelText,
  busy = false,
  tone = 'danger',
  initialFocus,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  const cancelRef = useRef<HTMLButtonElement>(null);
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
            <Box component="span" className="confirm-icon" aria-hidden="true">
              <Icon size={22} />
            </Box>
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
            {cancelText ?? t('common.cancel')}
          </SecondaryButton>
          <Button
            variant="contained"
            color={tone === 'danger' ? 'error' : 'primary'}
            onClick={onConfirm}
            loading={busy}
          >
            {confirmText}
          </Button>
        </ButtonRow>
      </Box>
    </AppDialog>
  );
}
