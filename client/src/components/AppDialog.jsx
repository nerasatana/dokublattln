import Dialog from '@mui/material/Dialog';

/**
 * MUI Dialog with the app's rules: focus starts on initialFocusRef once the dialog is visible
 * (instead of the dialog itself), and while busy it cannot be closed (Esc, backdrop click).
 * paperSx: extra styles for the dialog box; all other props go to MUI's Dialog.
 */
export default function AppDialog({ open, busy = false, onClose, initialFocusRef, paperSx, children, ...rest }) {
  return (
    <Dialog
      open={Boolean(open)}
      onClose={() => {
        if (!busy) onClose();
      }}
      disableAutoFocus
      slotProps={{
        transition: { onEntered: () => initialFocusRef?.current?.focus() },
        ...(paperSx && { paper: { sx: paperSx } }),
      }}
      {...rest}
    >
      {children}
    </Dialog>
  );
}
