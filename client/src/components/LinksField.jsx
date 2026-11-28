import { Plus, Trash2 } from 'lucide-react';
import { MAX_LINK_LABEL_LENGTH, MAX_LINKS, MAX_URL_LENGTH, normalizeUrl } from '../../../shared/links.js';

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

/** Links in the entry form (new entry and "Bearbeiten"); saved together with the entry. */
export default function LinksField({ links, setLinks, errors = {}, onFix, locked = false }) {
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
      <legend>Links</legend>
      <p id="links-help" className="field-help">
        Webseiten zum Thema, z. B. Hersteller, Online-Formular oder Ansprechpartner. Die Bezeichnung ist optional.
      </p>

      {links.length > 0 && (
        <ul className="links-field-list">
          {links.map((l, i) => (
            <li key={l.key} className="links-field-row">
              <div className="links-field-inputs">
                <input
                  id={`${l.key}-url`}
                  type="text"
                  inputMode="url"
                  autoComplete="url"
                  maxLength={MAX_URL_LENGTH}
                  value={l.url}
                  onChange={update(l.key, 'url')}
                  placeholder="Adresse, z. B. www.oegk.at"
                  aria-label={`Link ${i + 1}: Adresse`}
                  aria-invalid={errors[l.key] ? 'true' : undefined}
                  aria-describedby={errors[l.key] ? `${l.key}-error` : undefined}
                  disabled={locked}
                />
                <input
                  type="text"
                  maxLength={MAX_LINK_LABEL_LENGTH}
                  value={l.label}
                  onChange={update(l.key, 'label')}
                  placeholder="Bezeichnung"
                  aria-label={`Link ${i + 1}: Bezeichnung`}
                  disabled={locked}
                />
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => remove(l.key)}
                  aria-label={`Link ${i + 1} entfernen`}
                  title="Entfernen"
                  disabled={locked}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
              {errors[l.key] && (
                <p id={`${l.key}-error`} className="field-error">
                  {errors[l.key]}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {links.length < MAX_LINKS ? (
        <div>
          <button type="button" className="btn btn-secondary btn-small" onClick={add} disabled={locked}>
            <Plus aria-hidden="true" size={16} />
            Link hinzufügen
          </button>
        </div>
      ) : (
        <p className="field-help">Die Höchstzahl von {MAX_LINKS} Links ist erreicht.</p>
      )}
    </fieldset>
  );
}
