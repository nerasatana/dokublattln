import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup, { type RadioGroupProps } from '@mui/material/RadioGroup';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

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
  className?: string;
}

// A radio group shown as tiles or pills: the radio itself is only for screen readers and the keyboard.
// options: [{ value, label, className, title }]
const ChoiceField = ({ label, name, value, onChange, options, className }: ChoiceFieldProps) => {
  return (
    <FormControl component='fieldset' className='choice-field'>
      <FormLabel component='legend'>{label}</FormLabel>
      <RadioGroup row name={name} value={value} onChange={onChange} className={className}>
        {options.map((option) => (
          <FormControlLabel
            key={option.value}
            value={option.value}
            className={option.className}
            title={option.title}
            control={<Radio className='sr-only' disableRipple />}
            label={option.label}
            disableTypography
          />
        ))}
      </RadioGroup>
    </FormControl>
  );
};

export default ChoiceField;

/** Tile content: the icon, its name only for screen readers. */
export const IconLabel = ({ Icon, label }: { Icon: LucideIcon; label: string }) => {
  return (
    <>
      <Icon aria-hidden='true' size={20} />
      <Box component='span' className='sr-only'>
        {label}
      </Box>
    </>
  );
};
