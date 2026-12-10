import IconButton from '@mui/material/IconButton';

export default function IconAction({ label, tone = 'neutral', sx, children, ...rest }) {
  const hover = { '&:hover': { color: tone === 'danger' ? 'var(--danger)' : 'var(--text)' } };
  return (
    <IconButton aria-label={label} sx={[hover, ...(Array.isArray(sx) ? sx : sx ? [sx] : [])]} {...rest}>
      {children}
    </IconButton>
  );
}
