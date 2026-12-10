import { styled } from '@mui/material/styles';

const StyledToneIcon = styled('span', { shouldForwardProp: (prop) => prop !== 'size' })<{ size?: number }>(
  ({ theme, size = 2.1 }) => ({
    display: 'grid',
    placeItems: 'center',
    flex: 'none',
    width: `${size}rem`,
    height: `${size}rem`,
    borderRadius: theme.shape.borderRadius,
    background: 'var(--tone-bg)',
    color: 'var(--tone-text)',
  }),
);

export default StyledToneIcon;
