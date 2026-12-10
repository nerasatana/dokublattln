import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

export const StyledSearchArea = styled('form')(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(2),
  margin: theme.spacing(1, 0, 4.5),
}));

export const StyledSearchHeading = styled(Typography)({
  fontSize: 'var(--font-display)',
  fontWeight: 700,
  letterSpacing: '-0.025em',
}) as typeof Typography;

// Big deviation: large hero search field instead of the default TextField size
export const StyledSearchField = styled(TextField)(({ theme }) => ({
  '& .MuiInputBase-root': { boxShadow: theme.shadows[2], fontSize: 'var(--font-xl)' },
  '& .MuiInputBase-input': { paddingTop: theme.spacing(2), paddingBottom: theme.spacing(2) },
  '& .MuiInputAdornment-root': { color: theme.palette.text.secondary },
}));
