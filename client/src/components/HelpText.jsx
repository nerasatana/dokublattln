import Typography from '@mui/material/Typography';

/** Small muted hint below or above a field (.field-help in styles.css). */
export default function HelpText({ className, children, ...rest }) {
  return (
    <Typography className={className ? `field-help ${className}` : 'field-help'} {...rest}>
      {children}
    </Typography>
  );
}

/** "Die Höchstzahl von 20 Fotos ist erreicht." – shown instead of an add button at the limit. */
export function LimitHint({ max, what }) {
  return (
    <HelpText>
      Die Höchstzahl von {max} {what} ist erreicht.
    </HelpText>
  );
}
