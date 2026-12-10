import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

export const StyledResultsHead = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1, 2),
  marginBottom: theme.spacing(2),
}));

export const StyledResultCount = styled(Typography)(({ theme }) => ({
  margin: 0,
  fontWeight: 600,
  color: theme.palette.text.secondary,
}));

export const StyledCorrectionNote = styled('span')(({ theme }) => ({
  display: 'block',
  marginBottom: theme.spacing(0.5),
  fontWeight: 400,
  color: theme.palette.text.primary,
}));
