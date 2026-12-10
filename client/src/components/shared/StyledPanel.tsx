import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

export const StyledPanel = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2, 2.5, 2.5),
  '@media print': { marginBottom: theme.spacing(1.5), '& h2': { breakAfter: 'avoid' } },
})) as typeof Paper;

export const StyledPanelHead = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1, 2),
  marginBottom: theme.spacing(1),
  '& h2': { margin: 0 },
}));

export const StyledBodyText = styled(Typography)({
  whiteSpace: 'pre-wrap',
  margin: 0,
});
