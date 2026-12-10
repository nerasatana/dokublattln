import Alert from '@mui/material/Alert';
import { styled } from '@mui/material/styles';

const StyledMessage = styled(Alert)(({ theme }) => ({
  marginBottom: theme.spacing(2),
  '@media print': { display: 'none' },
}));

export default StyledMessage;
