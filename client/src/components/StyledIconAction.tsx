import IconButton from '@mui/material/IconButton';
import { styled } from '@mui/material/styles';

const StyledIconAction = styled(IconButton, { shouldForwardProp: (prop) => prop !== 'tone' })<{
  tone: 'neutral' | 'danger';
}>(({ theme, tone }) => ({
  '&:hover': { color: tone === 'danger' ? theme.palette.error.main : theme.palette.text.primary },
}));

export default StyledIconAction;
