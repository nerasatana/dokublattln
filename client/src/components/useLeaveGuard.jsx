import { useCallback, useEffect, useRef } from 'react';
import { useBlocker } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';
import Typography from '@mui/material/Typography';
import ConfirmDialog from './ConfirmDialog.jsx';

/**
 * Asks before leaving a page with unsaved changes (while `active`):
 * links, the back button and "Abbrechen" inside the app get a dialog; reloading or closing the tab
 * gets the browser's own question. Changes of the search part only (same page) are never stopped.
 *
 * Returns the dialog to render, allowLeave(true) right before a navigation that must go through
 * (after saving) and allowLeave(false) to switch the protection back on.
 * onDiscard runs when the user confirms leaving in the dialog.
 */
export function useLeaveGuard(active, { onDiscard } = {}) {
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
      onConfirm={() => {
        onDiscard?.();
        blocker.proceed?.();
      }}
      onCancel={() => blocker.reset?.()}
    >
      <Typography>
        Deine Änderungen sind noch nicht gespeichert. Wenn du die Seite verlässt, gehen sie verloren.
      </Typography>
    </ConfirmDialog>
  );

  // Stable, so it can be used anywhere without re-creating effects
  const allowLeave = useCallback((value) => {
    allowed.current = value;
  }, []);

  return { dialog, allowLeave };
}
