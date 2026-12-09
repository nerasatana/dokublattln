import { useTranslation } from 'react-i18next';
import { LayoutGrid, List } from 'lucide-react';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { setViewPreference, useViewPreference } from '../viewPreference.js';

const VIEWS = [
  { value: 'cards', Icon: LayoutGrid },
  { value: 'list', Icon: List },
];

/** Switches a page's items between tiles and a list; page: 'entry', 'category' or 'tag'. */
export default function ViewToggle({ page }) {
  const { t } = useTranslation();
  const view = useViewPreference(page);
  return (
    <ToggleButtonGroup
      exclusive
      value={view}
      onChange={(_, value) => value && setViewPreference(page, value)}
      aria-label={t('view.label')}
      className="view-toggle"
    >
      {VIEWS.map(({ value, Icon }) => (
        <ToggleButton key={value} value={value} aria-label={t(`view.${value}`)} title={t(`view.${value}`)}>
          <Icon aria-hidden="true" size={16} />
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
