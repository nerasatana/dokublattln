import { styled } from '@mui/material/styles';

export const StyledSplitLayout = styled('div', { shouldForwardProp: (prop) => prop !== 'noPhoto' })<{
  noPhoto?: boolean;
}>(({ theme, noPhoto }) => ({
  display: 'grid',
  gridTemplateColumns: noPhoto ? 'minmax(0, 48rem)' : '1fr',
  gap: theme.spacing(3),
  [theme.breakpoints.up('md')]: !noPhoto && {
    gridTemplateColumns: 'minmax(0, 5fr) minmax(0, 6fr)',
    alignItems: 'start',
  },
  '@media print': { display: 'block' },
}));

export const StyledPhotoColumn = styled('figure')(({ theme }) => ({
  margin: 0,
  display: 'grid',
  gap: theme.spacing(1.5),
  justifyItems: 'start',
  '@media print': { marginBottom: theme.spacing(2) },
}));

export const StyledFormColumn = styled('div', { shouldForwardProp: (prop) => prop !== 'narrow' })<{
  narrow?: boolean;
}>(({ theme, narrow }) => ({
  maxWidth: narrow ? '48rem' : 'none',
  display: 'grid',
  gap: theme.spacing(2),
  minWidth: 0,
  '@media print': { display: 'block' },
}));
