import { useTranslation } from 'react-i18next';
import Typography from '@mui/material/Typography';

export default function HelpText({ className, children, ...rest }) {
  return (
    <Typography className={className ? `field-help ${className}` : 'field-help'} {...rest}>
      {children}
    </Typography>
  );
}

/** kind: 'photos', 'attachments' or 'links' */
export function LimitHint({ max, kind }) {
  const { t } = useTranslation();
  return <HelpText>{t(`limits.${kind}`, { max })}</HelpText>;
}
