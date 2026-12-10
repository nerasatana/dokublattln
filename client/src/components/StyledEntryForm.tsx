import Paper from '@mui/material/Paper';
import { styled } from '@mui/material/styles';

export const StyledEntryForm = styled(Paper)(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(2),
  padding: theme.spacing(2.5),
})) as typeof Paper;

export const StyledMarkdownPreview = styled('div')(({ theme }) => ({
  minHeight: '18.5rem',
  padding: theme.spacing(1, 2),
  border: `1px dashed ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  background: theme.palette.action.hover,
}));
