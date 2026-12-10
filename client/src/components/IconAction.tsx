import IconButton, { type IconButtonProps } from '@mui/material/IconButton';

type IconActionProps = IconButtonProps & { label: string; tone?: 'neutral' | 'danger' };

const IconAction = ({ label, tone = 'neutral', sx, children, ...rest }: IconActionProps) => {
  const hover = { '&:hover': { color: tone === 'danger' ? 'var(--danger)' : 'var(--text)' } };
  return (
    <IconButton aria-label={label} sx={[hover, ...(Array.isArray(sx) ? sx : sx ? [sx] : [])]} {...rest}>
      {children}
    </IconButton>
  );
};

export default IconAction;
