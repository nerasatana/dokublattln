import Stack from '@mui/material/Stack';
import { styled } from '@mui/material/styles';

export const StyledCategoryPreview = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(1),
}));
