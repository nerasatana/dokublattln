import TextField from '@mui/material/TextField';
import { MAX_LINK_LABEL_LENGTH, MAX_URL_LENGTH } from '../../../shared/links.js';

export function UrlField({ ariaLabel, ...rest }) {
  return (
    <TextField
      size="small"
      placeholder="z. B. www.beispiel.at"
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
