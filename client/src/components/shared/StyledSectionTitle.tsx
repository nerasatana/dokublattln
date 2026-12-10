import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

const StyledSectionTitle = styled(Typography)(({ theme }) => ({
  display: 'block',
  margin: theme.spacing(4.5, 0, 2),
  color: theme.palette.text.secondary,
})) as typeof Typography;

export default StyledSectionTitle;
