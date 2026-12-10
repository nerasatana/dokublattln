import type { RefObject } from 'react';
import Dialog, { type DialogProps } from '@mui/material/Dialog';
import type { PaperProps } from '@mui/material/Paper';
import type { SxProps, Theme } from '@mui/material/styles';

type AppDialogProps = Omit<DialogProps, 'open' | 'onClose'> & {
  open: unknown;
  busy?: boolean;
  onClose: () => void;
  initialFocusRef?: RefObject<HTMLElement | null>;
  paperSx?: SxProps<Theme>;
  paperProps?: PaperProps;
  backdropSx?: SxProps<Theme>;
};

// Focus starts on initialFocusRef once the dialog is visible; while busy it cannot be closed.
const AppDialog = ({
  open,
  busy = false,
  onClose,
  initialFocusRef,
  paperSx,
  paperProps,
  backdropSx,
  children,
  ...rest
}: AppDialogProps) => {
  return (
    <Dialog
      open={Boolean(open)}
      onClose={() => {
        if (!busy) onClose();
      }}
      disableAutoFocus
      slotProps={{
        transition: { onEntered: () => initialFocusRef?.current?.focus() },
        ...((paperSx || paperProps) && { paper: { ...paperProps, sx: paperSx } }),
        ...(backdropSx && { backdrop: { sx: backdropSx } }),
      }}
      {...rest}
    >
      {children}
    </Dialog>
  );
};

export default AppDialog;
