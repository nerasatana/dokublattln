import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

const StyledNote = styled(Typography)(({ theme }) => ({
  margin: theme.spacing(2, 0, 0),
  color: theme.palette.text.secondary,
}));

export default StyledNote;
