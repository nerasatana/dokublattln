import IconButton from '@mui/material/IconButton';

/**
 * Small square button with only an icon (remove, move, rotate, close …).
 * label: what screen readers announce (aria-label); title: optional tooltip.
 * tone: 'danger' turns red on hover (removing things), 'neutral' only darkens.
 */
export default function IconAction({ label, tone = 'neutral', sx, children, ...rest }) {
  const hover = { '&:hover': { color: tone === 'danger' ? 'var(--danger)' : 'var(--text)' } };
  return (
    <IconButton aria-label={label} sx={[hover, ...(Array.isArray(sx) ? sx : sx ? [sx] : [])]} {...rest}>
      {children}
    </IconButton>
  );
}
