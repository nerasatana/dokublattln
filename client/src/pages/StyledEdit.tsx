import Stack from '@mui/material/Stack';
import { styled } from '@mui/material/styles';

export const StyledConflictActions = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  gap: theme.spacing(1),
  marginTop: theme.spacing(1),
}));
