import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import { alpha, styled } from '@mui/material/styles';

export const StyledDialogTitle = styled(DialogTitle)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
  overflowWrap: 'anywhere',
}));

export const StyledDialogIcon = styled('span', { shouldForwardProp: (prop) => prop !== 'tone' })<{
  tone: 'danger' | 'neutral';
}>(({ theme, tone }) => {
  const color = tone === 'danger' ? theme.palette.error.main : theme.palette.primary.main;
  return {
    display: 'grid',
    placeItems: 'center',
    flex: 'none',
    width: '2.75rem',
    height: '2.75rem',
    borderRadius: '50%',
    background: alpha(color, 0.15),
    color,
  };
});

export const StyledDialogFields = styled(DialogContent)(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(2),
  '&&': { paddingTop: theme.spacing(1) },
}));
