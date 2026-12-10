import List from '@mui/material/List';
import { styled } from '@mui/material/styles';

const StyledTagChips = styled(List)(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing(0.5),
  margin: 0,
  padding: 0,
  listStyle: 'none',
}));

export default StyledTagChips;
