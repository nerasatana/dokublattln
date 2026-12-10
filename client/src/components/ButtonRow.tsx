import type { StackProps } from '@mui/material/Stack';
import StyledButtonRow from './StyledButtonRow.tsx';

const ButtonRow = ({ children, ...rest }: StackProps) => {
  return <StyledButtonRow {...rest}>{children}</StyledButtonRow>;
};

export default ButtonRow;
