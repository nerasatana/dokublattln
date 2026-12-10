import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import { styled } from '@mui/material/styles';

export const StyledLinksList = styled(List)(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(1),
  margin: 0,
  padding: 0,
  listStyle: 'none',
}));

export const StyledLinksRow = styled(ListItem)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: '3fr 2fr auto',
  gap: theme.spacing(1),
  alignItems: 'start',
  padding: 0,
  [theme.breakpoints.down('sm')]: {
    gridTemplateColumns: '1fr auto',
    '& > :nth-child(2)': { gridColumn: 1, gridRow: 2 },
    '& > :nth-child(3)': { gridColumn: 2, gridRow: '1 / span 2', alignSelf: 'center' },
    '& + &': { paddingTop: theme.spacing(1), borderTop: `1px dashed ${theme.palette.divider}` },
  },
}));
