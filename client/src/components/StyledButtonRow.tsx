import Stack from '@mui/material/Stack';
import { styled } from '@mui/material/styles';

const StyledButtonRow = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  gap: theme.spacing(1),
}));

export default StyledButtonRow;
