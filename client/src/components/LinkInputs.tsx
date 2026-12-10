import { useTranslation } from 'react-i18next';
import TextField from '@mui/material/TextField';
import { MAX_LINK_LABEL_LENGTH, MAX_URL_LENGTH } from '#shared/links.ts';

export function UrlField({ ariaLabel, ...rest }) {
  const { t } = useTranslation();
  return (
    <TextField
      size="small"
      placeholder={t('links.urlPlaceholder')}
      slotProps={{
        htmlInput: { inputMode: 'url', autoComplete: 'url', maxLength: MAX_URL_LENGTH, 'aria-label': ariaLabel },
      }}
      {...rest}
    />
  );
}

export function LinkLabelField({ ariaLabel, ...rest }) {
  return (
    <TextField
      size="small"
      slotProps={{ htmlInput: { maxLength: MAX_LINK_LABEL_LENGTH, 'aria-label': ariaLabel } }}
      {...rest}
    />
  );
}
