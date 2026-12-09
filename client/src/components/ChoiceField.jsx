import { Box, FormControl, FormControlLabel, FormLabel, Radio, RadioGroup } from '@mui/material';

// A radio group shown as tiles or pills: the radio itself is only for screen readers and the keyboard.
// options: [{ value, label, className, title }]
export default function ChoiceField({ label, name, value, onChange, options, className }) {
  return (
    <FormControl component="fieldset" className="choice-field">
      <FormLabel component="legend">{label}</FormLabel>
      <RadioGroup row name={name} value={value} onChange={onChange} className={className}>
        {options.map((option) => (
          <FormControlLabel
            key={option.value}
            value={option.value}
            className={option.className}
            title={option.title}
            control={<Radio className="sr-only" disableRipple />}
            label={option.label}
            disableTypography
          />
        ))}
      </RadioGroup>
    </FormControl>
  );
}

/** Tile content: the icon, its name only for screen readers. */
export function IconLabel({ Icon, label }) {
  return (
    <>
      <Icon aria-hidden="true" size={20} />
      <Box component="span" className="sr-only">
        {label}
      </Box>
    </>
  );
}
