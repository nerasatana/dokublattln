import { styled } from '@mui/material/styles';

const StyledTagOptionCount = styled('span')(({ theme }) => ({
  ...theme.typography.body2,
  marginLeft: theme.spacing(0.75),
  color: theme.palette.text.secondary,
}));

export default StyledTagOptionCount;
