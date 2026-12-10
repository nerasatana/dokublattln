import Pagination from '@mui/material/Pagination';
import { styled } from '@mui/material/styles';

const StyledPageNav = styled(Pagination)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'center',
  marginTop: theme.spacing(3),
  '& .MuiPagination-ul': { justifyContent: 'center' },
  '@media print': { display: 'none' },
}));

export default StyledPageNav;
