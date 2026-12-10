import { useState, type ComponentPropsWithRef, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import Box from '@mui/material/Box';

// The real <input type="file"> lies invisibly over the area: click, drag and keyboard work
// without extra logic, and screen readers see a normal file input.
type DropZoneProps = ComponentPropsWithRef<'input'> & {
  id: string;
  Icon: LucideIcon;
  title: ReactNode;
  note?: ReactNode;
  compact?: boolean;
};

const DropZone = ({ id, Icon, title, note, compact = false, disabled = false, ...inputProps }: DropZoneProps) => {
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
    <Box component='label' className={classes} htmlFor={id}>
      <Icon className='drop-zone-icon' aria-hidden='true' size={compact ? 22 : 32} />
      <Box component='span' className='drop-zone-text'>
        <Box component='span' className='drop-zone-title'>
          {title}
        </Box>
        {note && (
          <Box component='span' className='drop-zone-hint'>
            {note}
          </Box>
        )}
      </Box>
      <input
        id={id}
        type='file'
        className='drop-zone-input'
        disabled={disabled}
        onDragEnter={() => setDragging(true)}
        onDragLeave={() => setDragging(false)}
        onDrop={() => setDragging(false)}
        {...inputProps}
      />
    </Box>
  );
};

export default DropZone;
