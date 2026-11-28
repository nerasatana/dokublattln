import Stack from '@mui/material/Stack';

// role="status": screen readers announce the text without moving focus.
export default function Loading({ children }) {
  return (
    <Stack direction="row" className="loading-indicator" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{children}</span>
    </Stack>
  );
}
