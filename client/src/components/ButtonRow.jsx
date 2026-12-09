import Stack from '@mui/material/Stack';

export default function ButtonRow({ className, children, ...rest }) {
  return (
    <Stack direction="row" className={className ? `button-row ${className}` : 'button-row'} {...rest}>
      {children}
    </Stack>
  );
}
