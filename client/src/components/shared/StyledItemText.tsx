import { Link } from 'react-router-dom';
import { styled, type Theme } from '@mui/material/styles';

export const StyledItemText = styled('div', { shouldForwardProp: (prop) => prop !== 'inline' })<{ inline?: boolean }>(
  ({ theme, inline }) => ({
    gridArea: 'text',
    display: inline ? 'flex' : 'grid',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: inline ? theme.spacing(0.25, 1.5) : theme.spacing(0.25),
    minWidth: 0,
  }),
);

export const StyledItemName = styled('span')(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(1),
  fontWeight: theme.typography.fontWeightMedium,
  overflowWrap: 'anywhere',
}));

const count = ({ theme }: { theme: Theme }) => ({
  justifySelf: 'start',
  ...theme.typography.body2,
  color: theme.palette.text.secondary,
});

export const StyledItemCount = styled('span')(count);

export const StyledItemCountLink = styled(Link)(({ theme }) => ({
  ...count({ theme }),
  '&:hover': { color: theme.palette.primary.main },
}));
