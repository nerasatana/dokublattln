import { useTranslation } from 'react-i18next';
import Typography, { type TypographyProps } from '@mui/material/Typography';

const HelpText = ({ className, children, ...rest }: TypographyProps) => {
  return (
    <Typography className={className ? `field-help ${className}` : 'field-help'} {...rest}>
      {children}
    </Typography>
  );
};

export default HelpText;

/** kind: 'photos', 'attachments' or 'links' */
export const LimitHint = ({ max, kind }: { max: number; kind: 'photos' | 'attachments' | 'links' }) => {
  const { t } = useTranslation();
  return <HelpText>{t(`limits.${kind}`, { max })}</HelpText>;
};
