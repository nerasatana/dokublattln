import { Plus, Trash2 } from 'lucide-react';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import TextField from '@mui/material/TextField';
import { MAX_LINK_LABEL_LENGTH, MAX_LINKS, MAX_URL_LENGTH, normalizeUrl } from '../../../shared/links.js';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';

let nextKey = 0;
const withKey = (l) => ({ key: `link-${nextKey++}`, url: l.url ?? '', label: l.label ?? '' });

/** Entry links → form rows (each with a stable key) */
export const linksForForm = (links = []) => links.map(withKey);

const isEmpty = (l) => !l.url.trim() && !l.label.trim();

/** Form rows → server; completely empty rows are dropped. */
export const linksForServer = (rows) =>
  rows.filter((l) => !isEmpty(l)).map((l) => ({ url: l.url.trim(), label: l.label.trim() }));

/** { [key]: message } for rows with a missing or invalid address – checked before saving. */
export function linkErrors(rows) {
  const errors = {};
  for (const l of rows) {
    if (isEmpty(l)) continue;
    if (!l.url.trim()) errors[l.key] = 'Bitte eine Adresse eingeben – oder die Zeile entfernen.';
    else if (!normalizeUrl(l.url)) errors[l.key] = 'Keine gültige Webadresse (z. B. www.beispiel.at).';
  }
  return errors;
}

// Phones: label below the address, delete button to the right of both (grid of .links-field-inputs)
const PHONE = '@media (max-width: 560px)';

/** Links in the entry form (new entry and "Bearbeiten"); saved together with the entry. */
export default function LinksField({ links, setLinks, errors = {}, onFix, locked = false, hideLegend = false }) {
  const update = (key, field) => (event) => {
    const value = event.target.value;
    setLinks((prev) => prev.map((l) => (l.key === key ? { ...l, [field]: value } : l)));
    if (errors[key]) onFix?.(key);
  };

  function add() {
    const row = withKey({});
    setLinks((prev) => [...prev, row]);
    // Focus the new address field once it exists
    requestAnimationFrame(() => document.getElementById(`${row.key}-url`)?.focus());
  }

  function remove(key) {
    setLinks((prev) => prev.filter((l) => l.key !== key));
    if (errors[key]) onFix?.(key);
  }

  return (
    <fieldset className="attachments-field links-field">
      {/* hideLegend: the surrounding form section shows the title; screen readers still get it */}
      <legend className={hideLegend ? 'sr-only' : undefined}>Links</legend>
      <Typography id="links-help" className="field-help">
        Webseiten zum Thema, z. B. Hersteller, Online-Formular oder Ansprechpartner. Die Bezeichnung ist optional.
      </Typography>

      {links.length > 0 && (
        <List className="links-field-list">
          {links.map((l, i) => (
            <ListItem key={l.key} className="links-field-row">
              <Box className="links-field-inputs">
                <TextField
                  id={`${l.key}-url`}
                  size="small"
                  label="Adresse"
                  value={l.url}
                  onChange={update(l.key, 'url')}
                  placeholder="z. B. www.beispiel.at"
                  error={Boolean(errors[l.key])}
                  helperText={errors[l.key]}
                  disabled={locked}
                  slotProps={{
                    htmlInput: {
                      inputMode: 'url',
                      autoComplete: 'url',
                      maxLength: MAX_URL_LENGTH,
                      'aria-label': `Link ${i + 1}: Adresse`,
                    },
                  }}
                  sx={{ alignSelf: 'start' }}
                />
                <TextField
                  size="small"
                  label="Bezeichnung"
                  value={l.label}
                  onChange={update(l.key, 'label')}
                  disabled={locked}
                  slotProps={{ htmlInput: { maxLength: MAX_LINK_LABEL_LENGTH, 'aria-label': `Link ${i + 1}: Bezeichnung` } }}
                  sx={{ alignSelf: 'start', [PHONE]: { gridColumn: 1, gridRow: 2 } }}
                />
                <IconButton
                  onClick={() => remove(l.key)}
                  aria-label={`Link ${i + 1} entfernen`}
                  title="Entfernen"
                  disabled={locked}
                  sx={{
                    alignSelf: 'start',
                    '&:hover': { color: 'var(--danger)' },
                    [PHONE]: { gridColumn: 2, gridRow: '1 / span 2', alignSelf: 'center' },
                  }}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </IconButton>
              </Box>
            </ListItem>
          ))}
        </List>
      )}

      {links.length < MAX_LINKS ? (
        <Box>
          <Button
            size="small"
            variant="outlined"
            color="inherit"
            startIcon={<Plus aria-hidden="true" size={16} />}
            onClick={add}
            disabled={locked}
          >
            Link hinzufügen
          </Button>
        </Box>
      ) : (
        <Typography className="field-help">Die Höchstzahl von {MAX_LINKS} Links ist erreicht.</Typography>
      )}
    </fieldset>
  );
}
