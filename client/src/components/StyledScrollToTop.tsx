import Fab from '@mui/material/Fab';
import { styled } from '@mui/material/styles';

const StyledScrollToTop = styled(Fab, { shouldForwardProp: (prop) => prop !== 'visible' })<{ visible: boolean }>(
  ({ theme, visible }) => ({
    position: 'fixed',
    right: theme.spacing(2),
    bottom: theme.spacing(2),
    opacity: visible ? 1 : 0,
    visibility: visible ? 'visible' : 'hidden',
    transform: visible ? 'none' : `translateY(${theme.spacing(1)})`,
    transition: [
      theme.transitions.create(['opacity', 'transform']),
      `visibility 0s ${visible ? '0s' : `${theme.transitions.duration.shorter}ms`}`,
    ].join(', '),
    'body:has(.hit-bar) &': { bottom: theme.spacing(9.5) },
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    '@media print': { display: 'none' },
  }),
);

export default StyledScrollToTop;
