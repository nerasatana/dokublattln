import type { IconButtonProps } from '@mui/material/IconButton';
import StyledIconAction from './StyledIconAction.tsx';

type IconActionProps = IconButtonProps & { label: string; tone?: 'neutral' | 'danger' };

const IconAction = ({ label, tone = 'neutral', children, ...rest }: IconActionProps) => {
  return (
    <StyledIconAction aria-label={label} tone={tone} {...rest}>
      {children}
    </StyledIconAction>
  );
};

export default IconAction;
