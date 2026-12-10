import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Fade from '@mui/material/Fade';
import Stack from '@mui/material/Stack';
import type { ReactNode } from 'react';

// delay (ms): fade in only after that long, so a fast load doesn't flash the indicator.
const Loading = ({ children, delay = 0 }: { children?: ReactNode; delay?: number }) => {
  const indicator = (
    <Stack direction='row' className='loading-indicator' role='status'>
      <CircularProgress
        aria-hidden='true'
        size='1.4rem'
        thickness={5}
        sx={{
          flex: 'none',
          color: 'var(--primary)',
          '@media (prefers-reduced-motion: reduce)': { animationDuration: '3s' },
        }}
      />
      <Box component='span'>{children}</Box>
    </Stack>
  );
  if (!delay) return indicator;
  return (
    <Fade in appear style={{ transitionDelay: `${delay}ms` }}>
      {indicator}
    </Fade>
  );
};

export default Loading;
