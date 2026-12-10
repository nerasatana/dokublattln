import { Link } from 'react-router-dom';
import { styled } from '@mui/material/styles';

const StyledBackLink = styled(Link)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  marginBottom: theme.spacing(2),
  color: theme.palette.text.secondary,
  textDecoration: 'none',
  '&:hover': { color: theme.palette.primary.main },
  '@media print': { display: 'none' },
}));

export default StyledBackLink;
