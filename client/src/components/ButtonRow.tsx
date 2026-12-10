import Stack, { type StackProps } from '@mui/material/Stack';

const ButtonRow = ({ className, children, ...rest }: StackProps) => {
  return (
    <Stack direction='row' className={className ? `button-row ${className}` : 'button-row'} {...rest}>
      {children}
    </Stack>
  );
};

export default ButtonRow;
