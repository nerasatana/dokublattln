import type { RefObject } from 'react';
import Dialog, { type DialogProps } from '@mui/material/Dialog';
import type { PaperProps } from '@mui/material/Paper';

type AppDialogProps = Omit<DialogProps, 'open' | 'onClose'> & {
  open: unknown;
  busy?: boolean;
  onClose: () => void;
  initialFocusRef?: RefObject<HTMLElement | null>;
  paperProps?: PaperProps;
};

// Focus starts on initialFocusRef once the dialog is visible; while busy it cannot be closed.
const AppDialog = ({ open, busy = false, onClose, initialFocusRef, paperProps, children, ...rest }: AppDialogProps) => {
  return (
    <Dialog
      open={Boolean(open)}
      onClose={() => {
        if (!busy) onClose();
      }}
      disableAutoFocus
      slotProps={{
        transition: { onEntered: () => initialFocusRef?.current?.focus() },
        ...(paperProps && { paper: paperProps }),
      }}
      {...rest}
    >
      {children}
    </Dialog>
  );
};

export default AppDialog;
