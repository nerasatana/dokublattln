import Stack from '@mui/material/Stack';
import { styled } from '@mui/material/styles';

export const StyledPageHead = styled('header', { shouldForwardProp: (prop) => prop !== 'divided' })<{
  divided?: boolean;
}>(({ theme, divided }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: theme.spacing(2, 3),
  marginBottom: divided ? 0 : theme.spacing(3),
  ...(divided && { paddingBottom: theme.spacing(2.5), borderBottom: `1px solid ${theme.palette.divider}` }),
  '@media print': { marginBottom: theme.spacing(2) },
}));

export const StyledPageTitleBlock = styled('div')(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(1),
  justifyItems: 'start',
  minWidth: 0,
  flex: '1 1 28rem',
  '& h1': { margin: 0 },
}));

export const StyledPageActions = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(1),
}));
