import { Link } from 'react-router-dom';
import Button from '@mui/material/Button';
import { styled } from '@mui/material/styles';
import { visuallyHidden } from './shared/StyledVisuallyHidden.tsx';

export const StyledPager = styled('nav')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  [theme.breakpoints.down('sm')]: { width: '100%', justifyContent: 'space-between' },
}));

export const StyledPagerButton = styled(Button)({
  gap: 6,
  '&.Mui-disabled': { opacity: 0.45 },
}) as typeof Button;

export const StyledPagerText = styled('span')(({ theme }) => ({
  [theme.breakpoints.down('sm')]: visuallyHidden,
}));

export const StyledPagerPosition = styled('span')(({ theme }) => ({
  minWidth: '4.5rem',
  textAlign: 'center',
  color: theme.palette.text.secondary,
  fontVariantNumeric: 'tabular-nums',
  whiteSpace: 'nowrap',
}));

export const StyledPagerBottom = styled('nav')(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: theme.spacing(2),
  marginTop: theme.spacing(4),
  paddingTop: theme.spacing(3),
  borderTop: `1px solid ${theme.palette.divider}`,
  [theme.breakpoints.down('sm')]: { gridTemplateColumns: '1fr' },
  '@media print': { display: 'none' },
}));

export const StyledPagerCard = styled(Link, { shouldForwardProp: (prop) => prop !== 'next' })<{ next?: boolean }>(
  ({ theme, next }) => ({
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(0.5),
    minWidth: 0,
    padding: theme.spacing(1.75, 2),
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: theme.shape.borderRadius,
    background: theme.palette.background.paper,
    color: theme.palette.text.primary,
    textDecoration: 'none',
    '&:hover': { borderColor: theme.palette.primary.main, background: theme.palette.action.hover },
    ...(next && {
      gridColumn: 2,
      textAlign: 'right',
      '& > span:first-of-type': { justifyContent: 'flex-end' },
      [theme.breakpoints.down('sm')]: { gridColumn: 1 },
    }),
  }),
);

export const StyledPagerDirection = styled('span')(({ theme }) => ({
  ...theme.typography.body2,
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  color: theme.palette.text.secondary,
}));

export const StyledPagerTitle = styled('span')({
  fontWeight: 600,
  overflowWrap: 'anywhere',
});

export const StyledPagerEmpty = styled('span')(({ theme }) => ({
  [theme.breakpoints.down('sm')]: { display: 'none' },
}));
