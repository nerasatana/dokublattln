import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { keyframes, styled } from '@mui/material/styles';

const sway = keyframes({
  '0%, 100%': { transform: 'rotate(-6deg)' },
  '50%': { transform: 'rotate(6deg)' },
});

export const StyledNotFound = styled(Paper)(({ theme }) => ({
  maxWidth: '36rem',
  margin: theme.spacing(2, 'auto', 0),
  padding: theme.spacing(4, 2.5),
  textAlign: 'center',
  backgroundImage: 'radial-gradient(circle at 50% 0%, var(--primary-soft), transparent 70%)',
  [theme.breakpoints.up('sm')]: { marginTop: theme.spacing(6), padding: theme.spacing(5.5, 5) },
  '& .MuiStack-root': { justifyContent: 'center' },
})) as typeof Paper;

// Big deviation: oversized "404" with the swaying logo as the zero
export const StyledNotFoundCode = styled('div')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.1em',
  marginBottom: theme.spacing(2),
  color: theme.palette.primary.main,
  fontSize: 'var(--font-hero)',
  fontWeight: 800,
  lineHeight: 1,
  letterSpacing: '-0.04em',
  userSelect: 'none',
  '& svg': {
    width: '0.9em',
    height: '0.9em',
    transformOrigin: '50% 95%',
    animation: `${sway} 4s ease-in-out infinite`,
    '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
  },
}));

export const StyledNotFoundText = styled(Typography)(({ theme }) => ({
  maxWidth: '28rem',
  margin: theme.spacing(0, 'auto', 3),
  color: theme.palette.text.secondary,
}));

export const StyledNotFoundSearch = styled(Box)(({ theme }) => ({
  maxWidth: '26rem',
  margin: theme.spacing(0, 'auto', 2.5),
})) as typeof Box;
