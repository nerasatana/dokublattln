import Link from '@mui/material/Link';
import List from '@mui/material/List';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

export const StyledSimilar = styled('section')(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(1),
  padding: theme.spacing(2),
  borderRadius: theme.shape.borderRadius,
  background: 'var(--warning-soft)',
  border: '1px solid var(--warning-border)',
}));

export const StyledSimilarTitle = styled(Typography)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  margin: 0,
  fontWeight: 700,
  color: theme.palette.warning.main,
}));

export const StyledSimilarList = styled(List)(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(1),
  margin: 0,
  padding: 0,
  listStyle: 'none',
}));

export const StyledSimilarLink = styled(Link)(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(0.5),
  width: '100%',
  padding: theme.spacing(1, 1.5),
  background: theme.palette.background.paper,
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  color: theme.palette.text.primary,
  '&:hover': { borderColor: theme.palette.primary.main },
}));

export const StyledSimilarHead = styled('span')(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(1),
  fontWeight: 600,
  '& > svg': { color: theme.palette.text.secondary },
}));

export const StyledSimilarShared = styled('span')(({ theme }) => ({
  ...theme.typography.body2,
  color: theme.palette.text.secondary,
}));
