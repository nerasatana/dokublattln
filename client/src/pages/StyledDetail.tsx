import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

export const StyledDetailArticle = styled('article', { shouldForwardProp: (prop) => prop !== 'switching' })<{
  switching: boolean;
}>(({ switching }) => ({
  ...(switching && { opacity: 0.6, pointerEvents: 'none', transition: 'opacity 0.1s 0.15s' }),
}));

export const StyledDetailBar = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1, 2),
  marginBottom: theme.spacing(3),
  '& > a': { marginBottom: 0 },
  '@media print': { display: 'none' },
}));

export const StyledDetailActions = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(1),
  padding: theme.spacing(2, 0),
  marginBottom: theme.spacing(4),
  borderBottom: `1px solid ${theme.palette.divider}`,
  '& > :last-child': { marginLeft: 'auto' },
  '@media print': { display: 'none' },
}));

export const StyledDetailBlocks = styled('div')(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(2),
  minWidth: 0,
  '& > section': { ...theme.typography.body1, lineHeight: 1.65 },
  '@media print': { display: 'block' },
}));

export const StyledPrintInfo = styled(Typography)(({ theme }) => ({
  display: 'none',
  '@media print': {
    display: 'block',
    marginTop: theme.spacing(3),
    paddingTop: theme.spacing(1),
    borderTop: '1px solid #ccc',
    fontSize: '0.85rem',
    color: '#555',
  },
}));
