import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import { styled } from '@mui/material/styles';

export const StyledAttachmentList = styled(List)(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(1),
  margin: 0,
  padding: 0,
  listStyle: 'none',
}));

export const StyledAttachment = styled(ListItem, { shouldForwardProp: (prop) => prop !== 'failed' })<{
  failed?: boolean;
}>(({ theme, failed }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(1.5),
  padding: theme.spacing(1, 1, 1, 1.5),
  background: failed ? 'var(--danger-soft)' : theme.palette.action.hover,
  border: `1px solid ${failed ? theme.palette.error.main : theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  '@media print': { breakInside: 'avoid' },
}));

export const StyledAttachmentIcon = styled('span')(({ theme }) => ({
  display: 'grid',
  placeItems: 'center',
  width: '2.4rem',
  height: '2.4rem',
  borderRadius: theme.shape.borderRadius,
  background: 'var(--pdf-bg)',
  color: 'var(--pdf-text)',
}));

export const StyledAttachmentText = styled('span')(({ theme }) => ({
  flex: 1,
  minWidth: '10rem',
  display: 'flex',
  flexDirection: 'column',
  fontWeight: theme.typography.fontWeightMedium,
  overflowWrap: 'anywhere',
}));

export const StyledAttachmentInfo = styled('span', { shouldForwardProp: (prop) => prop !== 'failed' })<{
  failed?: boolean;
}>(({ theme, failed }) => ({
  ...theme.typography.body2,
  color: failed ? theme.palette.error.main : theme.palette.text.secondary,
  fontWeight: failed ? theme.typography.fontWeightMedium : theme.typography.fontWeightRegular,
}));

export const StyledAttachmentActions = styled('span')(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing(1),
  '@media print': { display: 'none' },
}));
