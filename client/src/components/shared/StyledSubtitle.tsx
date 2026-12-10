import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

const StyledSubtitle = styled(Typography)(({ theme }) => ({
  maxWidth: '42rem',
  margin: theme.spacing(-0.5, 0, 3),
  color: theme.palette.text.secondary,
}));

export default StyledSubtitle;
