import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import List from '@mui/material/List';
import { styled } from '@mui/material/styles';

export const StyledPreviewTitle = styled(DialogTitle)(({ theme }) => ({
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: theme.spacing(2),
})) as typeof DialogTitle;

export const StyledPreviewContent = styled(DialogContent)(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(2),
  background: theme.palette.background.default,
}));

export const StyledPreviewPhotos = styled(List)(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing(1),
  margin: 0,
  padding: 0,
  listStyle: 'none',
}));

export const StyledPreviewPhoto = styled('img', { shouldForwardProp: (prop) => prop !== 'small' })<{
  small: boolean;
}>(({ theme, small }) => ({
  display: 'block',
  maxWidth: '100%',
  maxHeight: small ? '10rem' : '22rem',
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
}));
