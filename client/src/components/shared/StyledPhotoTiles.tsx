import ButtonBase from '@mui/material/ButtonBase';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { styled, type Theme } from '@mui/material/styles';

export const StyledPhotoDrop = styled('div', { shouldForwardProp: (prop) => prop !== 'active' })<{
  active: boolean;
}>(({ theme, active }) => ({
  display: 'grid',
  gap: theme.spacing(2),
  padding: theme.spacing(2),
  border: `2px dashed ${active ? theme.palette.primary.main : theme.palette.divider}`,
  borderRadius: Number(theme.shape.borderRadius) * 2,
  background: active ? 'var(--primary-soft)' : theme.palette.background.paper,
  transition: theme.transitions.create(['border-color', 'background-color']),
}));

export const StyledPhotoGrid = styled(List)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(8.5rem, 1fr))',
  gap: theme.spacing(1.5),
  margin: 0,
  padding: 0,
  listStyle: 'none',
}));

export const StyledPhotoTile = styled(ListItem, { shouldForwardProp: (prop) => prop !== 'failed' })<{
  failed?: boolean;
}>(({ theme, failed }) => ({
  display: 'grid',
  gap: theme.spacing(0.5),
  minWidth: 0,
  padding: 0,
  ...(failed && {
    gridColumn: '1 / -1',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: theme.spacing(1),
    padding: theme.spacing(1),
    border: `1px solid ${theme.palette.error.main}`,
    borderRadius: theme.shape.borderRadius,
  }),
}));

export const StyledPhotoTileMessage = styled('span')(({ theme }) => ({
  ...theme.typography.body2,
  display: 'flex',
  gap: theme.spacing(0.75),
  alignItems: 'flex-start',
  color: theme.palette.error.main,
  overflowWrap: 'anywhere',
  '& > svg': { flexShrink: 0, marginTop: 2 },
}));

const tileImage = (theme: Theme) => ({
  position: 'relative' as const,
  display: 'block',
  width: '100%',
  aspectRatio: '3 / 4',
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  overflow: 'hidden',
  background: theme.palette.action.hover,
  '& img': {
    position: 'absolute' as const,
    inset: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover' as const,
    objectPosition: 'top',
  },
});

export const StyledPhotoTileImage = styled(ButtonBase)(({ theme }) => ({
  ...tileImage(theme),
  cursor: 'zoom-in',
  '&.Mui-disabled': { cursor: 'progress' },
}));

export const StyledPhotoTileFrame = styled('span')(({ theme }) => tileImage(theme));

export const StyledPhotoTileName = styled('span')(({ theme }) => ({
  ...theme.typography.caption,
  marginRight: 'auto',
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  color: theme.palette.text.secondary,
}));

export const StyledPhotoTileBadge = styled('span')(({ theme }) => ({
  ...theme.typography.caption,
  position: 'absolute',
  left: theme.spacing(0.75),
  top: theme.spacing(0.75),
  padding: theme.spacing(0.25, 1),
  borderRadius: 'var(--radius-pill)',
  background: 'var(--overlay)',
  color: 'var(--on-overlay)',
  fontWeight: 600,
}));

export const StyledPhotoTileLoading = styled('span')(({ theme }) => ({
  position: 'absolute',
  inset: 0,
  display: 'grid',
  placeItems: 'center',
  background: `color-mix(in srgb, ${theme.palette.background.paper} 65%, transparent)`,
  color: theme.palette.text.primary,
}));

export const StyledPhotoTileActions = styled(Stack)({
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'flex-end',
  minWidth: 0,
});

export const StyledPhotoDropEmpty = styled(Typography)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: theme.spacing(0.75),
  margin: 0,
  padding: theme.spacing(3, 0, 1),
  textAlign: 'center',
  color: theme.palette.text.secondary,
  '& svg': { color: theme.palette.primary.main },
}));

export const StyledPhotoDropActions = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.spacing(1, 1.5),
  '& .MuiButton-root:focus-within': { outline: '3px solid var(--focus)', outlineOffset: 2 },
}));

export const StyledPhotoDropHint = styled('span')(({ theme }) => ({
  ...theme.typography.body2,
  color: theme.palette.text.secondary,
}));

export const StyledHiddenInput = styled('input')({
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  height: 1,
  overflow: 'hidden',
  position: 'absolute',
  whiteSpace: 'nowrap',
  width: 1,
});
