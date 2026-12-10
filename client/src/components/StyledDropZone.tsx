import { styled } from '@mui/material/styles';

export const StyledDropZone = styled('label', {
  shouldForwardProp: (prop) => !['compact', 'active', 'disabled'].includes(String(prop)),
})<{ compact: boolean; active: boolean; disabled: boolean }>(({ theme, compact, active, disabled }) => ({
  position: 'relative',
  display: 'flex',
  flexDirection: compact ? 'row' : 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.spacing(1),
  minHeight: compact ? 0 : '13rem',
  padding: compact ? theme.spacing(2) : theme.spacing(3),
  margin: 0,
  textAlign: 'center',
  border: `2px dashed ${active ? theme.palette.primary.main : theme.palette.divider}`,
  borderRadius: Number(theme.shape.borderRadius) * (compact ? 1 : 2),
  background: active ? 'var(--primary-soft)' : theme.palette.background.paper,
  cursor: disabled ? 'not-allowed' : 'pointer',
  opacity: disabled ? 0.55 : 1,
  transition: theme.transitions.create(['border-color', 'background-color']),
  '&:hover': !disabled && { borderColor: theme.palette.primary.main, background: 'var(--primary-soft)' },
  '&:focus-within': { outline: '3px solid var(--focus)', outlineOffset: 2 },
  '& > svg': { color: theme.palette.primary.main },
}));

export const StyledDropZoneText = styled('span')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(0.25),
  fontWeight: 600,
  overflowWrap: 'anywhere',
}));

export const StyledDropZoneHint = styled('span')(({ theme }) => ({
  ...theme.typography.body2,
  color: theme.palette.text.secondary,
}));

export const StyledDropZoneInput = styled('input')({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  opacity: 0,
  cursor: 'inherit',
});
