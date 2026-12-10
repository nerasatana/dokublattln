import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import type { RadioGroupProps } from '@mui/material/RadioGroup';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import StyledVisuallyHidden from './shared/StyledVisuallyHidden.tsx';
import { StyledChoice, StyledChoiceRadio, StyledChoices } from './StyledChoiceField.tsx';

export interface Choice {
  value: string;
  label: ReactNode;
  className?: string;
  title?: string;
}

interface ChoiceFieldProps {
  label: ReactNode;
  name?: string;
  value: string;
  onChange: RadioGroupProps['onChange'];
  options: Choice[];
  variant: 'icons' | 'tones';
}

// A radio group shown as tiles or pills: the radio itself is only for screen readers and the keyboard.
const ChoiceField = ({ label, name, value, onChange, options, variant }: ChoiceFieldProps) => {
  return (
    <FormControl component='fieldset'>
      <FormLabel component='legend'>{label}</FormLabel>
      <StyledChoices row name={name} value={value} onChange={onChange} variant={variant}>
        {options.map((option) => (
          <StyledChoice
            key={option.value}
            value={option.value}
            className={option.className}
            title={option.title}
            control={<StyledChoiceRadio disableRipple />}
            label={option.label}
            disableTypography
            variant={variant}
          />
        ))}
      </StyledChoices>
    </FormControl>
  );
};

export default ChoiceField;

/** Tile content: the icon, its name only for screen readers. */
export const IconLabel = ({ Icon, label }: { Icon: LucideIcon; label: string }) => {
  return (
    <>
      <Icon aria-hidden='true' size={20} />
      <StyledVisuallyHidden component='span'>{label}</StyledVisuallyHidden>
    </>
  );
};
