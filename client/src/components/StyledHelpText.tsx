import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

const StyledHelpText = styled(Typography)(({ theme }) => ({
  ...theme.typography.body2,
  margin: 0,
  color: theme.palette.text.secondary,
}));

export default StyledHelpText;
