import Box from '@mui/material/Box';
import Chip, { type ChipProps } from '@mui/material/Chip';
import type { ButtonHTMLAttributes, ReactElement, ReactNode } from 'react';

type FilterChipProps = Omit<ChipProps, 'label' | 'icon'> &
  Pick<ButtonHTMLAttributes<HTMLButtonElement>, 'title'> & {
    label: ReactNode;
    icon?: ReactElement;
    count?: number | null;
    countLabel?: string;
    endIcon?: ReactNode;
    pressed?: boolean;
    tone?: keyof typeof PRESSED;
    remove?: boolean;
  };

const PRESSED = {
  primary: { background: 'var(--primary)', borderColor: 'var(--primary)', color: 'var(--on-primary)' },
  warning: { background: 'var(--warning)', borderColor: 'var(--warning)', color: 'var(--bg)' },
};

// Round toggle button for filters – an MUI Chip rendered as <button>.
// remove: a selected filter that is removed on click (soft colour, endIcon e.g. an X).
export default function FilterChip({
  label,
  icon,
  count,
  countLabel,
  endIcon,
  pressed,
  tone = 'primary',
  size = 'medium',
  remove = false,
  sx,
  ...rest
}: FilterChipProps) {
  const on = pressed && !remove;
  const small = size === 'small';
  return (
    <Chip
      component="button"
      type="button"
      size={size}
      aria-pressed={remove ? undefined : Boolean(pressed)}
      icon={icon}
      label={
        <>
          {label}
          {count != null && (
            <Box component="span" className="filter-chip-count" aria-label={countLabel}>
              {count}
            </Box>
          )}
          {endIcon}
        </>
      }
      sx={[
        {
          height: 'auto',
          gap: '0.4rem',
          padding: small ? '0.15rem 0.3rem 0.15rem 0.6rem' : '0.4rem 0.85rem',
          border: '1px solid var(--border-strong)',
          borderRadius: 'var(--radius-pill)',
          background: 'var(--surface)',
          color: 'var(--text)',
          font: 'inherit',
          fontSize: small ? 'var(--font-sm)' : 'var(--font-md)',
          fontWeight: 500,
          lineHeight: 'inherit',
          transition: 'background-color 0.15s, border-color 0.15s',
          '&:hover': { borderColor: 'var(--primary)', background: 'var(--surface)' },
          '& .MuiChip-icon': { m: 0, color: 'inherit' },
          '& .MuiChip-label': {
            display: 'inline-flex',
            alignItems: 'center',
            gap: small ? '0.3rem' : '0.4rem',
            p: 0,
            overflow: 'visible',
          },
          '& .filter-chip-count': {
            display: 'inline-grid',
            placeItems: 'center',
            minWidth: small ? '1.2rem' : '1.4rem',
            px: small ? '0.3rem' : '0.35rem',
            borderRadius: 'var(--radius-pill)',
            fontSize: small ? 'var(--font-2xs)' : 'var(--font-xs)',
            fontWeight: 700,
            background: 'var(--surface-2)',
            color: 'var(--text-muted)',
          },
        },
        on && {
          ...PRESSED[tone],
          '&:hover': PRESSED[tone],
          '& .filter-chip-count': {
            background: `color-mix(in srgb, ${PRESSED[tone].color} 25%, transparent)`,
            color: 'inherit',
          },
        },
        remove && {
          fontSize: '1rem',
          fontWeight: 600,
          background: 'var(--primary-soft)',
          borderColor: 'var(--primary)',
          color: 'var(--primary-text)',
          '&:hover': { background: 'var(--surface)', borderColor: 'var(--primary)' },
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
      {...rest}
    />
  );
}
