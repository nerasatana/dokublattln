import Stack from '@mui/material/Stack';

/** Row of buttons (layout from .button-row in styles.css); className adds e.g. "form-actions". */
export default function ButtonRow({ className, children, ...rest }) {
  return (
    <Stack direction="row" className={className ? `button-row ${className}` : 'button-row'} {...rest}>
      {children}
    </Stack>
  );
}
