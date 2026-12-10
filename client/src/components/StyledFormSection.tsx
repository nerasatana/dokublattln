import Stack from '@mui/material/Stack';
import { styled } from '@mui/material/styles';

export const StyledFormSection = styled('section')(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(2),
  padding: theme.spacing(2),
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  background: theme.palette.background.default,
  [theme.breakpoints.up('sm')]: { padding: theme.spacing(2.5) },
}));

export const StyledFormSectionHead = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1.5),
}));

export const StyledFormSectionTitle = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(1),
  '& h2': { margin: 0 },
}));

export const StyledFormSectionIcon = styled('span')(({ theme }) => ({
  display: 'grid',
  placeItems: 'center',
  flex: 'none',
  width: '2rem',
  height: '2rem',
  borderRadius: '50%',
  background: 'var(--primary-soft)',
  color: theme.palette.primary.main,
}));
