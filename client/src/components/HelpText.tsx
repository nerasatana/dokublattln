import { useTranslation } from 'react-i18next';
import type { TypographyProps } from '@mui/material/Typography';
import StyledHelpText from './StyledHelpText.tsx';

const HelpText = (props: TypographyProps) => <StyledHelpText {...props} />;

export default HelpText;

export const LimitHint = ({ max, kind }: { max: number; kind: 'photos' | 'attachments' | 'links' }) => {
  const { t } = useTranslation();
  return <HelpText>{t(`limits.${kind}`, { max })}</HelpText>;
};
