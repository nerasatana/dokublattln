import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import { styled } from '@mui/material/styles';

type View = { view: 'cards' | 'list' };
const notView = { shouldForwardProp: (prop: PropertyKey) => prop !== 'view' };

export const StyledCategoryList = styled(
  List,
  notView,
)<View>(({ theme, view }) => ({
  margin: 0,
  padding: 0,
  listStyle: 'none',
  display: 'grid',
  gridTemplateColumns: view === 'list' ? 'minmax(0, 1fr)' : 'repeat(auto-fill, minmax(13rem, 1fr))',
  gap: theme.spacing(view === 'list' ? 1 : 2),
  [theme.breakpoints.down('sm')]: view === 'cards' && {
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: theme.spacing(1),
  },
}));

export const StyledCategoryItem = styled(
  ListItem,
  notView,
)<View>(({ theme, view }) => ({
  display: 'grid',
  alignItems: view === 'list' ? 'center' : 'start',
  gap: theme.spacing(view === 'list' ? 2 : 1),
  padding: theme.spacing(view === 'list' ? 1 : 2),
  background: theme.palette.background.paper,
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: Number(theme.shape.borderRadius) * 2,
  ...(view === 'list'
    ? { gridTemplateColumns: 'auto minmax(0, 1fr) auto', gridTemplateAreas: "'icon text actions'" }
    : { gridTemplateColumns: 'auto 1fr', gridTemplateAreas: "'icon actions' 'text text'" }),
}));

export const StyledCategoryActions = styled('span')({
  gridArea: 'actions',
  display: 'flex',
  justifyContent: 'flex-end',
});
