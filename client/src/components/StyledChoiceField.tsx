import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import { styled } from '@mui/material/styles';
import { visuallyHidden } from './shared/StyledVisuallyHidden.tsx';

type Variant = { variant: 'icons' | 'tones' };
const notVariant = { shouldForwardProp: (prop: PropertyKey) => prop !== 'variant' };

export const StyledChoices = styled(
  RadioGroup,
  notVariant,
)<Variant>(({ theme, variant }) =>
  variant === 'icons'
    ? { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(2.6rem, 1fr))', gap: theme.spacing(0.5) }
    : { gap: theme.spacing(0.5) },
);

// Big deviation: MUI shows radio buttons; here the choices are tiles and pills
export const StyledChoice = styled(
  FormControlLabel,
  notVariant,
)<Variant>(({ theme, variant }) => ({
  margin: 0,
  display: 'grid',
  placeItems: 'center',
  border: `2px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  transition: theme.transitions.create('border-color'),
  '&:hover': { borderColor: theme.palette.text.secondary },
  '&:has(input:focus-visible)': { outline: '3px solid var(--focus)', outlineOffset: 2 },
  ...(variant === 'icons'
    ? {
        height: '2.6rem',
        color: theme.palette.text.secondary,
        '&:has(input:checked)': {
          borderColor: theme.palette.primary.main,
          background: theme.palette.action.selected,
          color: theme.palette.primary.main,
        },
      }
    : {
        padding: theme.spacing(0.5, 1.5),
        borderRadius: 'var(--radius-pill)',
        ...theme.typography.body2,
        fontWeight: theme.typography.fontWeightMedium,
        background: 'var(--tone-bg)',
        color: 'var(--tone-text)',
        '&:has(input:checked)': { borderColor: 'var(--tone-text)' },
      }),
}));

export const StyledChoiceRadio = styled(Radio)(visuallyHidden);
