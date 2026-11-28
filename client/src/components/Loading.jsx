import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';

// role="status": screen readers announce the text without moving focus (the spinner itself is hidden).
export default function Loading({ children }) {
  return (
    <Stack direction="row" className="loading-indicator" role="status">
      <CircularProgress
        aria-hidden="true"
        size="1.4rem"
        thickness={5}
        sx={{
          flex: 'none',
          color: 'var(--primary)',
          '@media (prefers-reduced-motion: reduce)': { animationDuration: '3s' },
        }}
      />
      <span>{children}</span>
    </Stack>
  );
}
