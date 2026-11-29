import CircularProgress from '@mui/material/CircularProgress';
import Fade from '@mui/material/Fade';
import Stack from '@mui/material/Stack';

// role="status": screen readers announce the text without moving focus (the spinner itself is hidden).
// delay (ms): fade in only after that long, so a fast load doesn't flash the indicator.
export default function Loading({ children, delay = 0 }) {
  const indicator = (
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
  if (!delay) return indicator;
  return (
    <Fade in appear style={{ transitionDelay: `${delay}ms` }}>
      {indicator}
    </Fade>
  );
}
