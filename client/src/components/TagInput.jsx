import { useEffect, useState } from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import { loadTags } from '../api.js';
import Box from '@mui/material/Box';

// Same duplicate rule as tagsAsList on the server; filtering also ignores accents, like the search.
const sameKey = (t) => t.toLocaleLowerCase('de');
const fold = (t) => sameKey(t).normalize('NFD').replace(/\p{M}/gu, '');
// Suggestions are { tag, count }, chosen and typed tags plain strings
const textOf = (o) => (typeof o === 'string' ? o : (o?.tag ?? ''));

export const tagList = (text) =>
  String(text ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

/**
 * Chips with suggestions from the existing tags. value/onChange use the form's text form "a, b",
 * so the server API and the unsaved-changes check stay as they are.
 */
export default function TagInput({ id, label, value, onChange, error, helperText, inputRef, required }) {
  const [known, setKnown] = useState([]);
  const [input, setInput] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const chosen = tagList(value);

  useEffect(() => {
    loadTags()
      .then(setKnown)
      .catch(() => {}); // without suggestions the field still works
  }, []);

  // Adds typed or pasted text ("a, b"); an existing tag keeps its spelling, duplicates are dropped
  function commit(next) {
    const seen = new Set();
    const list = next
      .flatMap((t) => tagList(t))
      .map((t) => known.find((k) => sameKey(k.tag) === sameKey(t))?.tag ?? t)
      .filter((t) => !seen.has(sameKey(t)) && seen.add(sameKey(t)));
    const added = list.filter((t) => !chosen.some((c) => sameKey(c) === sameKey(t)));
    const removed = chosen.filter((c) => !list.some((t) => sameKey(c) === sameKey(t)));
    if (added.length) setAnnouncement(`Tag ${added.map((t) => `„${t}“`).join(', ')} hinzugefügt.`);
    else if (removed.length) setAnnouncement(`Tag ${removed.map((t) => `„${t}“`).join(', ')} entfernt.`);
    onChange(list.join(', '));
  }

  function addInput(text = input) {
    if (!text.trim()) return;
    commit([...chosen, text]);
    setInput('');
  }

  function filterOptions(options, { inputValue }) {
    const typed = inputValue.trim();
    const shown = options.filter((o) => fold(o.tag).includes(fold(typed)));
    const exists = typed && [...known.map((k) => k.tag), ...chosen].some((t) => sameKey(t) === sameKey(typed));
    return typed && !exists && !typed.includes(',') ? [...shown, { tag: typed, isNew: true }] : shown;
  }

  return (
    <>
      <Autocomplete
        multiple
        freeSolo
        id={id}
        options={known}
        value={chosen}
        inputValue={input}
        onInputChange={(event, text, reason) => {
          if (reason !== 'reset') setInput(text);
        }}
        onChange={(event, next) => {
          commit(next.map(textOf));
          setInput('');
        }}
        filterOptions={filterOptions}
        filterSelectedOptions
        isOptionEqualToValue={(a, b) => sameKey(textOf(a)) === sameKey(textOf(b))}
        getOptionLabel={textOf}
        renderOption={({ key, ...props }, o) => (
          <li key={key} {...props}>
            {o.isNew ? (
              `„${o.tag}“ als neuen Tag hinzufügen`
            ) : (
              <>
                {o.tag}
                <Box component="span" className="tag-option-count">
                  ({o.count})
                </Box>
              </>
            )}
          </li>
        )}
        renderInput={(params) => (
          <TextField
            {...params}
            label={label}
            required={required}
            error={error}
            helperText={helperText}
            inputRef={inputRef}
            onKeyDown={(event) => {
              // A comma or Tab ends the tag (Enter is handled by the Autocomplete)
              if (event.key === ',' || (event.key === 'Tab' && input.trim())) {
                if (event.key === ',') event.preventDefault();
                addInput();
              }
            }}
            onPaste={(event) => {
              const text = event.clipboardData.getData('text');
              if (!text.includes(',')) return;
              event.preventDefault();
              addInput(`${input},${text}`);
            }}
            onBlur={() => addInput()}
          />
        )}
      />
      <Box component="span" className="sr-only" role="status">
        {announcement}
      </Box>
    </>
  );
}
