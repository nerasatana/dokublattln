import Chip from '@mui/material/Chip';

// Colours of a pressed chip: the normal filters in the main colour, "Zu kontrollieren" in the warning colour.
const PRESSED = {
  primary: { background: 'var(--primary)', borderColor: 'var(--primary)', color: 'var(--on-primary)' },
  warning: { background: 'var(--warning)', borderColor: 'var(--warning)', color: 'var(--bg)' },
};

/**
 * Round toggle button for filters (category, "Zu kontrollieren", tags) – an MUI Chip rendered as <button>.
 * pressed: on/off (aria-pressed); icon: optional lucide icon before the text; count: small number at the end;
 * tone: 'primary' | 'warning' (colour when pressed); size: 'medium' | 'small' (compact, e.g. the tags in the tag filter);
 * remove: a selected filter that is removed on click (soft colour, endIcon e.g. an X).
 */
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
}) {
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
            <span className="filter-chip-count" aria-label={countLabel}>
              {count}
            </span>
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
          borderRadius: '999px',
          background: 'var(--surface)',
          color: 'var(--text)',
          font: 'inherit',
          fontSize: small ? '0.85rem' : '0.92rem',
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
            borderRadius: '999px',
            fontSize: small ? '0.72rem' : '0.82rem',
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
