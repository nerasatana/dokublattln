import Card from '@mui/material/Card';
import List from '@mui/material/List';
import { styled } from '@mui/material/styles';

export const StyledOptions = styled(List)(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(2),
  maxWidth: '46rem',
  margin: 0,
  padding: 0,
  listStyle: 'none',
}));

export const StyledOption = styled(Card)(({ theme }) => ({
  width: '100%',
  transition: theme.transitions.create(['box-shadow', 'transform', 'border-color']),
  '&:hover': { transform: 'translateY(-2px)', borderColor: theme.palette.primary.main },
  '& .MuiCardActionArea-root': {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(2),
    padding: theme.spacing(2.5),
    [theme.breakpoints.down('sm')]: { gap: theme.spacing(1.5), padding: theme.spacing(2) },
  },
  '& .MuiCardActionArea-root > svg:last-child': {
    color: theme.palette.text.secondary,
    transition: theme.transitions.create(['transform', 'color']),
    [theme.breakpoints.down('sm')]: { display: 'none' },
  },
  '&:hover .MuiCardActionArea-root > svg:last-child': {
    transform: 'translateX(3px)',
    color: theme.palette.primary.main,
  },
}));

export const StyledOptionText = styled('span')(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(0.25),
  flex: 1,
  minWidth: 0,
}));
