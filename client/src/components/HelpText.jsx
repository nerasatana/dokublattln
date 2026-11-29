import Typography from '@mui/material/Typography';

export default function HelpText({ className, children, ...rest }) {
  return (
    <Typography className={className ? `field-help ${className}` : 'field-help'} {...rest}>
      {children}
    </Typography>
  );
}

export function LimitHint({ max, what }) {
  return (
    <HelpText>
      Die Höchstzahl von {max} {what} ist erreicht.
    </HelpText>
  );
}
