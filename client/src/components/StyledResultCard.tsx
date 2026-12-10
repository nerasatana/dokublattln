import { Link } from 'react-router-dom';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

const notList = (prop: PropertyKey) => prop !== 'list';

export const StyledCardLink = styled(Link, { shouldForwardProp: notList })<{ list: boolean }>(({ theme, list }) => ({
  display: 'flex',
  flexDirection: list ? 'row' : 'column',
  width: '100%',
  height: '100%',
  overflow: 'hidden',
  background: theme.palette.background.paper,
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: Number(theme.shape.borderRadius) * 2,
  color: theme.palette.text.primary,
  textDecoration: 'none',
  boxShadow: theme.shadows[1],
  transition: theme.transitions.create(['box-shadow', 'transform', 'border-color']),
  '&:hover': { transform: 'translateY(-2px)', boxShadow: theme.shadows[4], borderColor: theme.palette.text.secondary },
}));

export const StyledCardImage = styled('div', { shouldForwardProp: notList })<{ list: boolean }>(({ theme, list }) => ({
  position: 'relative',
  overflow: 'hidden',
  background: theme.palette.action.hover,
  ...(list
    ? {
        flex: 'none',
        width: '7.5rem',
        minHeight: '5.5rem',
        borderRight: `1px solid ${theme.palette.divider}`,
        [theme.breakpoints.down('sm')]: { width: '4.5rem', minHeight: '4.5rem' },
      }
    : { aspectRatio: '16 / 10', borderBottom: `1px solid ${theme.palette.divider}` }),
  '& img': {
    position: 'absolute',
    inset: 0,
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    objectPosition: 'top',
  },
}));

export const StyledCardNoPhoto = styled('span')({
  display: 'grid',
  placeItems: 'center',
  height: '100%',
  background: 'var(--tone-bg)',
  color: 'var(--tone-text)',
});

export const StyledCardText = styled('div', { shouldForwardProp: notList })<{ list: boolean }>(({ theme, list }) => ({
  display: 'grid',
  gap: theme.spacing(list ? 0.5 : 0.75),
  padding: theme.spacing(2),
  ...(list && {
    flex: 1,
    minWidth: 0,
    alignContent: 'center',
    padding: theme.spacing(1.5, 2),
    [theme.breakpoints.down('sm')]: { padding: theme.spacing(1, 1.5) },
  }),
}));

export const StyledCardHead = styled('span')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1),
}));

export const StyledCardLabels = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(0.75),
}));

export const StyledCardCounts = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  flexWrap: 'wrap',
  justifyContent: 'flex-end',
  gap: theme.spacing(0.25, 1.5),
}));

export const StyledCardCount = styled('span')(({ theme }) => ({
  ...theme.typography.body2,
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  fontWeight: 600,
  color: theme.palette.text.secondary,
}));

export const StyledCardTitle = styled(Typography, { shouldForwardProp: notList })<{ list: boolean }>(({ list }) => ({
  margin: 0,
  lineHeight: 1.3,
  fontSize: 'var(--font-lg)',
  ...(list && { fontSize: 'var(--font-md)' }),
}));

export const StyledCardSource = styled(Typography)(({ theme }) => ({
  ...theme.typography.body2,
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(0.75),
  margin: 0,
  fontWeight: 600,
  color: theme.palette.primary.main,
  overflowWrap: 'anywhere',
}));

export const StyledCardSnippet = styled(Typography, { shouldForwardProp: notList })<{ list: boolean }>(
  ({ theme, list }) => ({
    margin: 0,
    color: theme.palette.text.secondary,
    display: '-webkit-box',
    WebkitLineClamp: list ? 2 : 3,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  }),
);

export const StyledReviewBadge = styled(Chip, { shouldForwardProp: (prop) => prop !== 'floating' })<{
  floating: boolean;
}>(({ theme, floating }) => ({
  fontWeight: 700,
  ...(floating && {
    position: 'absolute',
    top: theme.spacing(1),
    left: theme.spacing(1),
    boxShadow: theme.shadows[1],
  }),
}));
