import { LayoutGrid, List } from 'lucide-react';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { setEntryView, useEntryView } from '../entryView.js';

const VIEWS = [
  { value: 'cards', label: 'Kacheln', Icon: LayoutGrid },
  { value: 'list', label: 'Liste', Icon: List },
];

/** Switches the entries between tiles and a list (for all lists on the start page). */
export default function ViewToggle() {
  const view = useEntryView();
  return (
    <ToggleButtonGroup
      exclusive
      value={view}
      onChange={(_, value) => value && setEntryView(value)}
      aria-label="Ansicht"
      className="view-toggle"
    >
      {VIEWS.map(({ value, label, Icon }) => (
        <ToggleButton key={value} value={value} aria-label={label} title={label}>
          <Icon aria-hidden="true" size={16} />
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
