import Dialog from '@mui/material/Dialog';

// Focus starts on initialFocusRef once the dialog is visible; while busy it cannot be closed.
export default function AppDialog({
  open,
  busy = false,
  onClose,
  initialFocusRef,
  paperSx,
  paperProps,
  backdropSx,
  children,
  ...rest
}) {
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
}
