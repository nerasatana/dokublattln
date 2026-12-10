import { useTranslation } from 'react-i18next';
import Typography, { type TypographyProps } from '@mui/material/Typography';

export default function HelpText({ className, children, ...rest }: TypographyProps) {
  return (
    <Typography className={className ? `field-help ${className}` : 'field-help'} {...rest}>
      {children}
    </Typography>
  );
}

/** kind: 'photos', 'attachments' or 'links' */
export function LimitHint({ max, kind }: { max: number; kind: 'photos' | 'attachments' | 'links' }) {
  const { t } = useTranslation();
  return <HelpText>{t(`limits.${kind}`, { max })}</HelpText>;
}
