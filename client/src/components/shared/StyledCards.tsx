import List from '@mui/material/List';
import { styled } from '@mui/material/styles';

const StyledCards = styled(List, { shouldForwardProp: (prop) => prop !== 'list' && prop !== 'loading' })<{
  list?: boolean;
  loading?: boolean;
}>(({ theme, list, loading }) => ({
  display: 'grid',
  gridTemplateColumns: list ? 'minmax(0, 1fr)' : 'repeat(auto-fill, minmax(250px, 1fr))',
  gap: theme.spacing(list ? 1 : 2),
  margin: 0,
  padding: 0,
  listStyle: 'none',
  opacity: loading ? 0.6 : 1,
}));

export default StyledCards;
