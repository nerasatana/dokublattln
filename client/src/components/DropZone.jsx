import { useState } from 'react';

// The real <input type="file"> lies invisibly over the area: click, drag and keyboard work
// without extra logic, and screen readers see a normal file input.
export default function DropZone({ id, Icon, title, note, compact = false, disabled = false, ...inputProps }) {
  const [dragging, setDragging] = useState(false);

  const classes = [
    'drop-zone',
    compact && 'drop-zone-compact',
    dragging && 'drop-zone-active',
    disabled && 'drop-zone-disabled',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <label className={classes} htmlFor={id}>
      <Icon className="drop-zone-icon" aria-hidden="true" size={compact ? 22 : 32} />
      <span className="drop-zone-text">
        <span className="drop-zone-title">{title}</span>
        {note && <span className="drop-zone-hint">{note}</span>}
      </span>
      <input
        id={id}
        type="file"
        className="drop-zone-input"
        disabled={disabled}
        onDragEnter={() => setDragging(true)}
        onDragLeave={() => setDragging(false)}
        onDrop={() => setDragging(false)}
        {...inputProps}
      />
    </label>
  );
}
