import { useTranslation } from 'react-i18next';
import TextField, { type TextFieldProps } from '@mui/material/TextField';

import { MAX_LINK_LABEL_LENGTH, MAX_URL_LENGTH } from '#shared/links.ts';

type LinkFieldProps = TextFieldProps & { ariaLabel?: string };
export const UrlField = ({ ariaLabel, ...rest }: LinkFieldProps) => {
  const { t } = useTranslation();
  return (
    <TextField
      size='small'
      placeholder={t('links.urlPlaceholder')}
      slotProps={{
        htmlInput: { inputMode: 'url', autoComplete: 'url', maxLength: MAX_URL_LENGTH, 'aria-label': ariaLabel },
      }}
      {...rest}
    />
  );
};

export const LinkLabelField = ({ ariaLabel, ...rest }: LinkFieldProps) => {
  return (
    <TextField
      size='small'
      slotProps={{ htmlInput: { maxLength: MAX_LINK_LABEL_LENGTH, 'aria-label': ariaLabel } }}
      {...rest}
    />
  );
};
