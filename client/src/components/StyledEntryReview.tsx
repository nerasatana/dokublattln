import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

export const StyledReviewNotice = styled(Alert)(({ theme }) => ({
  flexWrap: 'wrap',
  marginBottom: theme.spacing(3),
  '& .MuiAlert-message': { flex: '1 1 18rem', minWidth: 0 },
  '& .MuiAlert-action': { alignItems: 'center', margin: 0, padding: 0 },
  '@media print': { marginBottom: theme.spacing(2), breakInside: 'avoid', '& .MuiAlert-action': { display: 'none' } },
}));

export const StyledReviewText = styled(Typography)({
  margin: 0,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
});
