import Paper from '@mui/material/Paper';
import { styled } from '@mui/material/styles';

const StyledEmptyState = styled(Paper)(({ theme }) => ({
  display: 'grid',
  justifyItems: 'center',
  gap: theme.spacing(1),
  padding: theme.spacing(6, 3),
  textAlign: 'center',
  borderStyle: 'dashed',
  '& > svg': { color: theme.palette.text.secondary, marginBottom: theme.spacing(1) },
  '& p': { margin: 0, maxWidth: '34rem' },
  '& .MuiButton-root': { marginTop: theme.spacing(1.5) },
}));

export default StyledEmptyState;
