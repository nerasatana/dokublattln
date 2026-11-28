import { useEffect, useRef } from 'react';
import Alert from '@mui/material/Alert';

/**
 * Message at the top of a page or section (MUI Alert, look set in muiTheme.js).
 * kind="error" → role="alert" plus focus so it isn't missed; kind="success" → role="status".
 * Class "message": hidden when printing (styles.css).
 */
export default function Message({ kind = 'error', children }) {
  const ref = useRef(null);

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
      className="message"
      sx={{ mb: '1rem' }}
    >
      {children}
    </Alert>
  );
}
