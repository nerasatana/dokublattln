import Alert from '@mui/material/Alert';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Paper from '@mui/material/Paper';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

type View = { view: 'cards' | 'list' };
const notView = { shouldForwardProp: (prop: PropertyKey) => prop !== 'view' };

export const StyledTagBar = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1.5),
  marginBottom: theme.spacing(2.5),
}));

export const StyledTagSearch = styled(TextField)({
  flex: '1 1 auto',
  maxWidth: '22rem',
});

export const StyledTagSection = styled(Paper)(({ theme }) => ({
  overflow: 'hidden',
  '& + &': { marginTop: theme.spacing(2.5) },
})) as typeof Paper;

export const StyledTagSectionBar = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1),
  padding: theme.spacing(1.5, 2),
  borderBottom: `1px solid ${theme.palette.divider}`,
  background: theme.palette.action.hover,
}));

export const StyledTagSectionHead = styled(Typography)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
  margin: 0,
  minWidth: 0,
  overflowWrap: 'anywhere',
}));

export const StyledTagSectionBody = styled('div')(({ theme }) => ({
  padding: theme.spacing(2),
}));

export const StyledTagList = styled(
  List,
  notView,
)<View>(({ theme, view }) => ({
  margin: 0,
  padding: 0,
  listStyle: 'none',
  display: 'grid',
  gridTemplateColumns: view === 'list' ? 'minmax(0, 1fr)' : 'repeat(auto-fill, minmax(12rem, 1fr))',
  gap: theme.spacing(1),
  [theme.breakpoints.down('sm')]: { gridTemplateColumns: 'minmax(0, 1fr)' },
}));

export const StyledTagItem = styled(
  ListItem,
  notView,
)<View>(({ theme, view }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1),
  padding: theme.spacing(view === 'list' ? 0.5 : 1, 1, view === 'list' ? 0.5 : 1, 2),
  background: theme.palette.background.paper,
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
}));

export const StyledTagActions = styled('span')({
  display: 'flex',
  flex: 'none',
});

export const StyledGroupDeleteChoice = styled(RadioGroup)(({ theme }) => ({
  margin: theme.spacing(1, 0),
}));

export const StyledGroupDeleteImpact = styled(Alert)(({ theme }) => ({
  margin: theme.spacing(1.5, 0, 2),
}));

export const StyledOrphanList = styled(List)(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(0.5),
  margin: theme.spacing(1, 0, 0),
  padding: theme.spacing(1, 1.5),
  listStyle: 'none',
  border: `1px solid ${theme.palette.warning.main}`,
  borderRadius: theme.shape.borderRadius,
  background: theme.palette.background.paper,
  ...theme.typography.body2,
  '& li': { display: 'grid', overflowWrap: 'anywhere' },
}));
