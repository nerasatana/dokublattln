import TextField from '@mui/material/TextField';
import { MAX_LINK_LABEL_LENGTH, MAX_URL_LENGTH } from '../../../shared/links.js';

// Input fields for one web link – used in the entry form (LinksField) and on the detail page (EntryLinks),
// so both have the same limits and keyboard hints. Other props (label, value, error, sx …) go to TextField.

/** Web address: URL keyboard on phones, browser suggestions for addresses. */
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

/** Optional label shown instead of the address. */
export function LinkLabelField({ ariaLabel, ...rest }) {
  return (
    <TextField
      size="small"
      slotProps={{ htmlInput: { maxLength: MAX_LINK_LABEL_LENGTH, 'aria-label': ariaLabel } }}
      {...rest}
    />
  );
}
