import Box from '@mui/material/Box';
import Fade from '@mui/material/Fade';
import type { ReactNode } from 'react';
import { StyledLoading, StyledLoadingSpinner } from './StyledLoading.tsx';

// delay (ms): fade in only after that long, so a fast load doesn't flash the indicator.
const Loading = ({ children, delay = 0 }: { children?: ReactNode; delay?: number }) => {
  const indicator = (
    <StyledLoading role='status'>
      <StyledLoadingSpinner aria-hidden='true' size='1.4rem' />
      <Box component='span'>{children}</Box>
    </StyledLoading>
  );
  if (!delay) return indicator;
  return (
    <Fade in appear style={{ transitionDelay: `${delay}ms` }}>
      {indicator}
    </Fade>
  );
};

export default Loading;
