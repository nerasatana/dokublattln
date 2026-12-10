import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import { styled } from '@mui/material/styles';
import { StyledPanel } from './shared/StyledPanel.tsx';

export const StyledEntryLinks = styled(StyledPanel)({
  minWidth: 0,
  '@media print': {
    '&:not(:has(.MuiListItem-root))': { display: 'none' },
    '& .MuiButton-root': { display: 'none' },
  },
}) as typeof Paper;

export const StyledLinksEmpty = styled(Typography)(({ theme }) => ({
  margin: 0,
  color: theme.palette.text.secondary,
  '@media print': { display: 'none' },
}));

export const StyledLinkList = styled(List)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: theme.spacing(1),
  margin: 0,
  padding: 0,
  listStyle: 'none',
}));

export const StyledLinkItem = styled(ListItem)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
  padding: theme.spacing(1, 1, 1, 1.5),
  background: theme.palette.action.hover,
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  '@media print': { padding: theme.spacing(0.5, 0), background: 'none', border: 'none', breakInside: 'avoid' },
}));

export const StyledLinkIcon = styled('span')(({ theme }) => ({
  display: 'grid',
  placeItems: 'center',
  flex: 'none',
  width: '2.4rem',
  height: '2.4rem',
  borderRadius: theme.shape.borderRadius,
  background: 'var(--primary-soft)',
  color: theme.palette.primary.main,
  '@media print': { display: 'none' },
}));

export const StyledLinkText = styled('span')({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minWidth: 0,
});

export const StyledLinkTitle = styled(Link)({
  fontWeight: 600,
  overflowWrap: 'anywhere',
  '& > svg': { marginLeft: 4, verticalAlign: -1, opacity: 0.7, '@media print': { display: 'none' } },
});

export const StyledLinkUrl = styled('span')(({ theme }) => ({
  ...theme.typography.body2,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  color: theme.palette.text.secondary,
  '@media print': { display: 'none' },
}));

export const StyledLinkUrlPrint = styled('span')({
  display: 'none',
  '@media print': { display: 'block', fontSize: '0.85rem', color: '#555', overflowWrap: 'anywhere' },
});

export const StyledLinkActions = styled('span')({
  display: 'flex',
  flex: 'none',
  '@media print': { display: 'none' },
});

export const StyledLinkForm = styled('form')(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(1.5),
  padding: theme.spacing(2),
  background: theme.palette.action.hover,
  border: `1px dashed ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  'ul + &': { marginTop: theme.spacing(1) },
  '@media print': { display: 'none' },
}));

export const StyledLinkFormFields = styled('div')(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: '3fr 2fr',
  gap: theme.spacing(1.5),
  [theme.breakpoints.down('sm')]: { gridTemplateColumns: '1fr' },
}));
