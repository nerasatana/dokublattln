import { useCallback, useEffect, useRef } from 'react';
import { useBlocker } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';
import Typography from '@mui/material/Typography';
import ConfirmDialog from './ConfirmDialog.jsx';

// Asks before leaving with unsaved changes: a dialog inside the app, the browser's own question on
// reload or closing the tab. Call allowLeave(true) right before a navigation that must go through.
// text: what would be lost (optional).
export function useLeaveGuard(active, text = 'Deine Änderungen sind noch nicht gespeichert.') {
  const activeRef = useRef(active);
  const allowed = useRef(false);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  // Reads the refs at navigation time, so a navigate() right after allowLeave(true) goes through
  const shouldBlock = useCallback(
    ({ currentLocation, nextLocation }) =>
      activeRef.current && !allowed.current && currentLocation.pathname !== nextLocation.pathname,
    [],
  );
  const blocker = useBlocker(shouldBlock);

  useEffect(() => {
    if (!active) return;
    const warn = (event) => {
      if (allowed.current) return;
      event.preventDefault();
      event.returnValue = ''; // older browsers only ask when this is set
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [active]);

  const dialog = (
    <ConfirmDialog
      isOpen={blocker.state === 'blocked'}
      title="Änderungen verwerfen?"
      Icon={TriangleAlert}
      confirmText="Verwerfen"
      cancelText="Weiter bearbeiten"
      onConfirm={() => blocker.proceed?.()}
      onCancel={() => blocker.reset?.()}
    >
      <Typography>{text} Wenn du die Seite verlässt, gehen sie verloren.</Typography>
    </ConfirmDialog>
  );

  const allowLeave = useCallback((value) => {
    allowed.current = value;
  }, []);

  return { dialog, allowLeave };
}
