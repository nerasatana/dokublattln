import Stack from '@mui/material/Stack';
import { styled } from '@mui/material/styles';
import AppDialog from './AppDialog.tsx';

export const StyledPhotoDialog = styled(AppDialog)(({ theme }) => ({
  '& .MuiDialog-paper': {
    margin: 0,
    maxWidth: '96vw',
    maxHeight: '96vh',
    padding: theme.spacing(1.5),
    boxShadow: 'none',
  },
  '& .MuiDialog-paper img': {
    display: 'block',
    maxWidth: 'calc(96vw - 1.5rem)',
    maxHeight: 'calc(96vh - 5rem)',
    margin: '0 auto',
    borderRadius: theme.shape.borderRadius,
  },
  '& .MuiBackdrop-root': { backgroundColor: 'var(--backdrop-strong)', backdropFilter: 'blur(3px)' },
}));

export const StyledPhotoBar = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  justifyContent: 'flex-end',
  alignItems: 'center',
  gap: theme.spacing(1),
  marginBottom: theme.spacing(1.5),
}));

export const StyledPhotoNav = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  marginRight: 'auto',
  fontWeight: theme.typography.fontWeightMedium,
  fontVariantNumeric: 'tabular-nums',
}));

export const StyledPhotoRotate = styled('span')({
  display: 'inline-flex',
});

export const StyledRotatedBox = styled('div')({
  position: 'relative',
  margin: '0 auto',
  '&& img': {
    position: 'absolute',
    top: '50%',
    left: '50%',
    maxWidth: 'none',
    maxHeight: 'none',
    margin: 0,
  },
});
