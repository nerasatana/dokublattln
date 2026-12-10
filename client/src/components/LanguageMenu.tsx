import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Languages } from 'lucide-react';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { LANGUAGES } from '#shared/i18n/index.ts';
import { setLanguage } from '../i18n.ts';

/** Header button that opens the list of languages; the choice is remembered. */
const LanguageMenu = () => {
  const { t, i18n } = useTranslation();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const choose = (code: string) => {
    setLanguage(code);
    setAnchor(null);
  };

  return (
    <>
      <IconButton
        className='nav-link nav-icon-button'
        onClick={(event) => setAnchor(event.currentTarget)}
        aria-label={t('nav.language')}
        title={t('nav.language')}
        aria-haspopup='menu'
        aria-expanded={anchor ? 'true' : undefined}
      >
        <Languages aria-hidden='true' size={18} />
      </IconButton>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {Object.entries(LANGUAGES).map(([code, { name }]) => (
          <MenuItem key={code} lang={code} selected={code === i18n.resolvedLanguage} onClick={() => choose(code)}>
            {name}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};

export default LanguageMenu;
