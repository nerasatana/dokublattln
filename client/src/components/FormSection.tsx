import { useId, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import HelpText from './HelpText.tsx';
import {
  StyledFormSection,
  StyledFormSectionHead,
  StyledFormSectionIcon,
  StyledFormSectionTitle,
} from './StyledFormSection.tsx';

interface FormSectionProps {
  Icon: LucideIcon;
  title: ReactNode;
  titleId?: string;
  hint?: ReactNode;
  hintId?: string;
  actions?: ReactNode;
  children?: ReactNode;
}

const FormSection = ({ Icon, title, titleId, hint, hintId, actions, children }: FormSectionProps) => {
  const ownId = useId();
  const headingId = titleId ?? ownId;

  return (
    <StyledFormSection aria-labelledby={headingId}>
      <Box>
        <StyledFormSectionHead>
          <StyledFormSectionTitle>
            <StyledFormSectionIcon aria-hidden='true'>
              <Icon size={17} />
            </StyledFormSectionIcon>
            <Typography variant='h2' id={headingId}>
              {title}
            </Typography>
          </StyledFormSectionTitle>
          {actions}
        </StyledFormSectionHead>
        {hint && <HelpText id={hintId}>{hint}</HelpText>}
      </Box>
      {children}
    </StyledFormSection>
  );
};

export default FormSection;
