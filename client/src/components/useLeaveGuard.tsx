import { useCallback, useEffect, useRef } from 'react';
import { useBlocker, type BlockerFunction } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { TriangleAlert } from 'lucide-react';
import Typography from '@mui/material/Typography';
import ConfirmDialog from './ConfirmDialog.tsx';

// Asks before leaving with unsaved changes (text: what would be lost): in-app dialog, browser question
// on reload or closing. Call allowLeave(true) right before a navigation that must go through.
export const useLeaveGuard = (active: boolean, text?: string) => {
  const { t } = useTranslation();
  const activeRef = useRef(active);
  const allowed = useRef(false);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  // Reads the refs at navigation time, so a navigate() right after allowLeave(true) goes through
  const shouldBlock = useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation }) =>
      activeRef.current && !allowed.current && currentLocation.pathname !== nextLocation.pathname,
    [],
  );
  const blocker = useBlocker(shouldBlock);

  useEffect(() => {
    if (!active) return;
    const warn = (event: BeforeUnloadEvent) => {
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
      title={t('leave.title')}
      Icon={TriangleAlert}
      confirmText={t('leave.discard')}
      cancelText={t('leave.keepEditing')}
      onConfirm={() => blocker.proceed?.()}
      onCancel={() => blocker.reset?.()}
    >
      <Typography>
        {text ?? t('leave.unsaved')} {t('leave.lost')}
      </Typography>
    </ConfirmDialog>
  );

  const allowLeave = useCallback((value: boolean) => {
    allowed.current = value;
  }, []);

  return { dialog, allowLeave };
};
