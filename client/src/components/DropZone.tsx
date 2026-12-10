import { useState, type ComponentPropsWithRef, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { StyledDropZone, StyledDropZoneHint, StyledDropZoneInput, StyledDropZoneText } from './StyledDropZone.tsx';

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

  return (
    <StyledDropZone htmlFor={id} compact={compact} active={dragging} disabled={disabled}>
      <Icon aria-hidden='true' size={compact ? 22 : 32} />
      <StyledDropZoneText>
        {title}
        {note && <StyledDropZoneHint>{note}</StyledDropZoneHint>}
      </StyledDropZoneText>
      <StyledDropZoneInput
        id={id}
        type='file'
        disabled={disabled}
        onDragEnter={() => setDragging(true)}
        onDragLeave={() => setDragging(false)}
        onDrop={() => setDragging(false)}
        {...inputProps}
      />
    </StyledDropZone>
  );
};

export default DropZone;
