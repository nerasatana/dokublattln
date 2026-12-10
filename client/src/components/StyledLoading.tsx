import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import { styled } from '@mui/material/styles';

export const StyledLoading = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(1.5),
  margin: theme.spacing(2, 0),
  fontWeight: theme.typography.fontWeightMedium,
}));

export const StyledLoadingSpinner = styled(CircularProgress)({
  '@media (prefers-reduced-motion: reduce)': { animationDuration: '3s' },
});
