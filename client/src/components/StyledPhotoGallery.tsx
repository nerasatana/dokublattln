import ButtonBase from '@mui/material/ButtonBase';
import List from '@mui/material/List';
import { styled } from '@mui/material/styles';

export const StyledGallery = styled('div')(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(1),
  width: '100%',
}));

export const StyledPhotoButton = styled(ButtonBase)(({ theme }) => ({
  display: 'block',
  width: 'fit-content',
  position: 'relative',
  borderRadius: Number(theme.shape.borderRadius) * 2,
  cursor: 'zoom-in',
  '& img': {
    display: 'block',
    width: 'auto',
    maxWidth: '100%',
    maxHeight: '20vh',
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 'inherit',
    background: theme.palette.background.paper,
  },
  '@media print': { display: 'none' },
}));

export const StyledPhotoHint = styled('span')(({ theme }) => ({
  position: 'absolute',
  right: theme.spacing(0.75),
  bottom: theme.spacing(0.75),
  display: 'inline-flex',
  padding: theme.spacing(0.75),
  borderRadius: '50%',
  background: 'var(--overlay)',
  color: 'var(--on-overlay)',
}));

export const StyledThumbs = styled(List)(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing(1),
  margin: 0,
  padding: 0,
  listStyle: 'none',
  '@media print': { display: 'none' },
}));

export const StyledThumb = styled(ButtonBase)(({ theme }) => ({
  display: 'block',
  width: '4.5rem',
  height: '4.5rem',
  border: `2px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  overflow: 'hidden',
  background: theme.palette.action.hover,
  '&:hover': { borderColor: theme.palette.text.secondary },
  "&[aria-current='true']": {
    borderColor: theme.palette.primary.main,
    boxShadow: `0 0 0 1px ${theme.palette.primary.main}`,
  },
  '& img': { display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' },
}));

export const StyledPrintPhotos = styled('div')(({ theme }) => ({
  display: 'none',
  '@media print': {
    display: 'block',
    '& img': {
      display: 'block',
      width: 'auto',
      maxWidth: '100%',
      maxHeight: '120mm',
      border: '1px solid #ccc',
      breakInside: 'avoid',
    },
    '& img + img': { marginTop: theme.spacing(1.5) },
  },
}));
