import { LoaderCircle } from 'lucide-react';
import { keyframes, styled } from '@mui/material/styles';

const spin = keyframes({ to: { transform: 'rotate(360deg)' } });

const StyledSpinner = styled(LoaderCircle)({
  animation: `${spin} 1s linear infinite`,
  '@media (prefers-reduced-motion: reduce)': { animationDuration: '3s' },
});

export default StyledSpinner;
