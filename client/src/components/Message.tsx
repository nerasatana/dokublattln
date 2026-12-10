import { useEffect, useRef, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';

// kind="error" → role="alert" plus focus so it isn't missed; kind="success" → role="status".
const Message = ({ kind = 'error', children }: { kind?: 'error' | 'success'; children?: ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (kind === 'error') ref.current?.focus();
  }, [kind, children]);

  if (!children) return null;
  return (
    <Alert
      ref={ref}
      severity={kind === 'error' ? 'error' : 'success'}
      role={kind === 'error' ? 'alert' : 'status'}
      tabIndex={-1}
      className='message'
      sx={{ mb: '1rem' }}
    >
      {children}
    </Alert>
  );
};

export default Message;
