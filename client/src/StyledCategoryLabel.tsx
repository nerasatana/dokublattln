import Chip from '@mui/material/Chip';
import { styled } from '@mui/material/styles';

const StyledCategoryLabel = styled(Chip)(({ theme }) => ({
  background: 'var(--tone-bg)',
  color: 'var(--tone-text)',
  fontWeight: theme.typography.fontWeightMedium,
  '& .MuiChip-icon': { color: 'inherit' },
})) as typeof Chip;

export default StyledCategoryLabel;
