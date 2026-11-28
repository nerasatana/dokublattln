import { useEffect, useRef } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import Typography from '@mui/material/Typography';

/** kind="error" → role="alert" plus focus so it isn't missed; kind="success" → role="status". */
export default function Message({ kind = 'error', children }) {
  const ref = useRef(null);

  useEffect(() => {
    if (kind === 'error') ref.current?.focus();
  }, [kind, children]);

  if (!children) return null;
  return (
    <Typography variant="body1"
      ref={ref}
      className={kind === 'error' ? 'error' : 'success'}
      role={kind === 'error' ? 'alert' : 'status'}
      tabIndex={-1}
    >
      {kind === 'error' ? <CircleAlert aria-hidden="true" size={20} /> : <CircleCheck aria-hidden="true" size={20} />}
      <span>{children}</span>
    </Typography>
  );
}
