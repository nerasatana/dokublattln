import { useEffect, useRef } from 'react';

// Confirmation dialog (instead of window.confirm) based on <dialog>. Focus deliberately starts on
// "Abbrechen" (configurable via initialFocus) so an accidental Enter deletes nothing.
export default function ConfirmDialog({
  isOpen,
  title,
  Icon,
  children,
  confirmText,
  busy = false,
  buttonClass = 'btn-danger-solid',
  initialFocus,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (isOpen && !dialog.open) {
      dialog.showModal();
      (initialFocus ?? cancelRef).current?.focus();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !busy) onCancel();
      }}
    >
      <div className="confirm-body">
        <div className="confirm-head">
          {Icon && (
            <span className="confirm-icon" aria-hidden="true">
              <Icon size={22} />
            </span>
          )}
          <h2 id="confirm-title">{title}</h2>
        </div>

        <div id="confirm-text" className="confirm-text">
          {children}
        </div>

        <div className="button-row confirm-buttons">
          <button ref={cancelRef} type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
            Abbrechen
          </button>
          <button type="button" className={`btn ${buttonClass}`} onClick={onConfirm} disabled={busy}>
            {busy ? 'Wird ausgeführt …' : confirmText}
          </button>
        </div>
      </div>
    </dialog>
  );
}
