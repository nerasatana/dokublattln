import { Link } from 'react-router-dom';
import ButtonBase from '@mui/material/ButtonBase';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import MuiLink from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

export const StyledMessageLink = styled(Link)(({ theme }) => ({
  color: 'inherit',
  fontWeight: theme.typography.fontWeightBold,
}));

export const StyledTrashExplanation = styled(Typography)(({ theme }) => ({
  margin: theme.spacing(-1, 0, 1.5),
  color: theme.palette.text.secondary,
}));

export const StyledTrashList = styled(List)(({ theme }) => ({
  margin: 0,
  padding: 0,
  listStyle: 'none',
  display: 'grid',
  gap: theme.spacing(1),
}));

export const StyledTrashItem = styled(ListItem)(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1.5, 2),
  padding: theme.spacing(1.5, 2),
  background: theme.palette.background.paper,
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
}));

export const StyledTrashInfo = styled('div')(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(0.5),
  justifyItems: 'start',
  minWidth: 0,
  flex: '1 1 18rem',
}));

export const StyledTrashTitle = styled(ButtonBase)(({ theme }) => ({
  font: 'inherit',
  fontWeight: theme.typography.fontWeightMedium,
  textAlign: 'left',
  overflowWrap: 'anywhere',
  '&:hover': { color: theme.palette.primary.main, textDecoration: 'underline' },
}));

export const StyledTrashFile = styled(MuiLink)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  fontWeight: theme.typography.fontWeightMedium,
  overflowWrap: 'anywhere',
}));

export const StyledTrashMeta = styled(Typography)(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing(0.5, 2),
  color: theme.palette.text.secondary,
})) as typeof Typography;

export const StyledTrashSymbol = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
}));
