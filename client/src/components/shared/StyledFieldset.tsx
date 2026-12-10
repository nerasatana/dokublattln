import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import { styled } from '@mui/material/styles';
import { visuallyHidden } from './StyledVisuallyHidden.tsx';

export const StyledFieldset = styled(FormControl)(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(1),
  minWidth: 0,
})) as typeof FormControl;

export const StyledLegend = styled(FormLabel)(({ theme }) => ({
  color: theme.palette.text.primary,
  fontWeight: 600,
})) as typeof FormLabel;

export const StyledHiddenLegend = styled(FormLabel)(visuallyHidden) as typeof FormLabel;
