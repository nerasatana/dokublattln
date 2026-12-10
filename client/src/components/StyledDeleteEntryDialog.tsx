import List from '@mui/material/List';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

export const StyledDeleteList = styled(List)(({ theme }) => ({
  margin: theme.spacing(0, 0, 1.5),
  paddingLeft: theme.spacing(2.5),
  color: theme.palette.text.secondary,
  overflowWrap: 'anywhere',
  '& li': { marginBottom: theme.spacing(0.25) },
}));

export const StyledRestoreText = styled(Typography)(({ theme }) => ({
  '& code': {
    fontSize: '0.9em',
    padding: '0 0.3em',
    background: theme.palette.action.hover,
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: theme.shape.borderRadius,
  },
}));
