import { useTranslation } from 'react-i18next';
import { LayoutGrid, List } from 'lucide-react';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { setViewPreference, useViewPreference, type View } from '../viewPreference.ts';

const VIEWS: { value: View; Icon: typeof List }[] = [
  { value: 'cards', Icon: LayoutGrid },
  { value: 'list', Icon: List },
];

/** Switches a page's items between tiles and a list; page: 'entry', 'category' or 'tag'. */
const ViewToggle = ({ page }: { page: Parameters<typeof useViewPreference>[0] }) => {
  const { t } = useTranslation();
  const view = useViewPreference(page);
  return (
    <ToggleButtonGroup
      exclusive
      value={view}
      onChange={(_, value: View | null) => value && setViewPreference(page, value)}
      aria-label={t('view.label')}
      className='view-toggle'
    >
      {VIEWS.map(({ value, Icon }) => (
        <ToggleButton key={value} value={value} aria-label={t(`view.${value}`)} title={t(`view.${value}`)}>
          <Icon aria-hidden='true' size={16} />
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
};

export default ViewToggle;
