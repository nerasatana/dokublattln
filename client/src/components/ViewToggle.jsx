import { LayoutGrid, List } from 'lucide-react';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { setViewPreference, useViewPreference } from '../viewPreference.js';

const VIEWS = [
  { value: 'cards', label: 'Kacheln', Icon: LayoutGrid },
  { value: 'list', label: 'Liste', Icon: List },
];

/** Switches a page's items between tiles and a list; page: 'entry', 'category' or 'tag'. */
export default function ViewToggle({ page }) {
  const view = useViewPreference(page);
  return (
    <ToggleButtonGroup
      exclusive
      value={view}
      onChange={(_, value) => value && setViewPreference(page, value)}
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
