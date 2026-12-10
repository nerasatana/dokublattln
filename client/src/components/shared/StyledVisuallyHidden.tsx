import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

export const visuallyHidden = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
} as const;

const StyledVisuallyHidden = styled(Typography)(visuallyHidden) as typeof Typography;

export default StyledVisuallyHidden;
