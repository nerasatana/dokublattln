import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { keyframes, styled } from '@mui/material/styles';
import { StyledPanel } from './shared/StyledPanel.tsx';

const stripes = keyframes({ to: { backgroundPosition: '28px 0' } });

const drop = keyframes({
  '0%': { opacity: 0, transform: 'translate(-2.6rem, -2.4rem) rotate(-18deg)' },
  '15%': { opacity: 1 },
  '55%': { opacity: 1, transform: 'translate(0, 0) rotate(0)' },
  '75%, 100%': { opacity: 0, transform: 'translate(0, 0) rotate(0)' },
});

export const StyledExportProgress = styled(StyledPanel)({
  textAlign: 'center',
}) as typeof Paper;

// Big deviation: custom animation of sheets dropping onto a stack while the PDF is created
export const StyledExportAnimation = styled('div')(({ theme }) => ({
  position: 'relative',
  width: '7rem',
  height: '5.5rem',
  margin: theme.spacing(0.5, 'auto', 2),
  '& > span': {
    position: 'absolute',
    bottom: 0,
    left: '50%',
    width: '3.4rem',
    height: '4.2rem',
    marginLeft: '-1.7rem',
    borderRadius: 'var(--radius-tiny)',
    border: `1.5px solid ${theme.palette.divider}`,
    background: `linear-gradient(${theme.palette.primary.main} 0 0) 0.55rem 0.7rem / 1.4rem 2px no-repeat, repeating-linear-gradient(${theme.palette.divider} 0 2px, transparent 2px 0.55rem) 0.55rem 1.3rem / 2.2rem 2.3rem no-repeat, ${theme.palette.background.paper}`,
  },
  '& > span:not(:last-child)': {
    opacity: 0,
    animation: `${drop} 2.4s cubic-bezier(0.3, 0.7, 0.4, 1) infinite`,
    '@media (prefers-reduced-motion: reduce)': { display: 'none' },
  },
  '& > span:nth-of-type(2)': { animationDelay: '0.8s' },
  '& > span:nth-of-type(3)': { animationDelay: '1.6s' },
  '& > span:last-child': {
    boxShadow: `3px 3px 0 -1px ${theme.palette.background.paper}, 3px 3px 0 0.5px ${theme.palette.divider}, 6px 6px 0 -1px ${theme.palette.background.paper}, 6px 6px 0 0.5px ${theme.palette.divider}`,
  },
}));

export const StyledExportStep = styled(Typography)(({ theme }) => ({
  minHeight: '1.55em',
  margin: theme.spacing(0, 0, 2),
  color: theme.palette.text.secondary,
}));

export const StyledExportBar = styled(LinearProgress)(({ theme }) => ({
  height: '0.85rem',
  borderRadius: 'var(--radius-pill)',
  '& .MuiLinearProgress-bar': {
    borderRadius: 'inherit',
    backgroundImage: 'repeating-linear-gradient(-45deg, var(--progress-stripes) 0 10px, transparent 10px 20px)',
    backgroundSize: '28px 28px',
    animation: `${stripes} 0.9s linear infinite`,
  },
  '@media (prefers-reduced-motion: reduce)': { '& .MuiLinearProgress-bar': { animation: 'none' } },
  marginBottom: theme.spacing(1),
}));

export const StyledExportFigures = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
  gap: theme.spacing(0.5, 2),
  color: theme.palette.text.secondary,
  fontVariantNumeric: 'tabular-nums',
  '& > :first-child': { fontWeight: 700, color: theme.palette.text.primary },
}));

export const StyledExportStat = styled(Paper)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.75),
  padding: theme.spacing(2, 2.25),
}));

export const StyledExportStatIcon = styled('span')(({ theme }) => ({
  display: 'grid',
  placeItems: 'center',
  flex: 'none',
  width: '2.6rem',
  height: '2.6rem',
  borderRadius: theme.shape.borderRadius,
  background: 'var(--primary-soft)',
  color: theme.palette.primary.main,
}));

export const StyledExportStatText = styled('span')(({ theme }) => ({
  ...theme.typography.body2,
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  color: theme.palette.text.secondary,
}));

export const StyledExportStatValue = styled('span')(({ theme }) => ({
  ...theme.typography.h5,
  fontWeight: 700,
  lineHeight: 1.2,
  color: theme.palette.text.primary,
  fontVariantNumeric: 'tabular-nums',
}));
