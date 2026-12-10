import Fab from '@mui/material/Fab';
import { styled } from '@mui/material/styles';

// MUI default: Fab (56 px, elevation 6, theme z-index "fab"); before: 3rem round icon button.
const StyledScrollToTop = styled(Fab, { shouldForwardProp: (prop) => prop !== 'visible' })<{ visible: boolean }>(
  ({ theme, visible }) => ({
    position: 'fixed',
    right: theme.spacing(2),
    bottom: theme.spacing(2),
    // Hidden = visibility too, so it can't be reached with Tab; the delay keeps the fade-out visible
    opacity: visible ? 1 : 0,
    visibility: visible ? 'visible' : 'hidden',
    transform: visible ? 'none' : `translateY(${theme.spacing(1)})`,
    transition: [
      theme.transitions.create(['opacity', 'transform']),
      `visibility 0s ${visible ? '0s' : `${theme.transitions.duration.shorter}ms`}`,
    ].join(', '),
    // Above the search hit bar, which sits centred at the bottom
    'body:has(.hit-bar) &': { bottom: theme.spacing(9.5) },
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    '@media print': { display: 'none' },
  }),
);

export default StyledScrollToTop;
