import { useId, useRef, type ReactNode, type RefObject } from 'react';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '@mui/material/Button';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import AppDialog from './AppDialog.tsx';
import { StyledDialogIcon, StyledDialogTitle } from './shared/StyledDialog.tsx';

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

const ConfirmDialog = ({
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
}: ConfirmDialogProps) => {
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
      <StyledDialogTitle id={`${id}-title`}>
        {Icon && (
          <StyledDialogIcon tone={tone === 'danger' ? 'danger' : 'neutral'} aria-hidden='true'>
            <Icon size={22} />
          </StyledDialogIcon>
        )}
        {title}
      </StyledDialogTitle>
      <DialogContent id={`${id}-text`}>{children}</DialogContent>
      <DialogActions>
        <Button variant='outlined' color='inherit' ref={cancelRef} onClick={onCancel} disabled={busy}>
          {cancelText ?? t('common.cancel')}
        </Button>
        <Button variant='contained' color={tone === 'danger' ? 'error' : 'primary'} onClick={onConfirm} loading={busy}>
          {confirmText}
        </Button>
      </DialogActions>
    </AppDialog>
  );
};

export default ConfirmDialog;
