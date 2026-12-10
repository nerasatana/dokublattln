import { useEffect, useState, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import { loadTags } from '../api.ts';
import type { TagInfo } from '#shared/types.ts';
import StyledVisuallyHidden from './shared/StyledVisuallyHidden.tsx';
import StyledTagOptionCount from './StyledTagInput.tsx';

type TagOption = { tag: string; count?: number; isNew?: boolean };

// Same duplicate rule as tagsAsList on the server; filtering also ignores accents, like the search.
const sameKey = (t: string) => t.toLocaleLowerCase('de');
const fold = (t: string) => sameKey(t).normalize('NFD').replace(/\p{M}/gu, '');
// Suggestions are { tag, count }, chosen and typed tags plain strings
const textOf = (o: TagOption | string | null) => (typeof o === 'string' ? o : (o?.tag ?? ''));

export const tagList = (text: string | null | undefined) =>
  String(text ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

/**
 * Chips with suggestions from the existing tags. value/onChange use the form's text form "a, b",
 * so the server API and the unsaved-changes check stay as they are.
 */
interface TagInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: boolean;
  helperText?: string;
  inputRef?: Ref<HTMLInputElement>;
  required?: boolean;
}

const TagInput = ({ id, label, value, onChange, error, helperText, inputRef, required }: TagInputProps) => {
  const { t } = useTranslation();
  const [known, setKnown] = useState<TagInfo[]>([]);
  const [input, setInput] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const chosen = tagList(value);

  useEffect(() => {
    loadTags()
      .then(setKnown)
      .catch(() => {}); // without suggestions the field still works
  }, []);

  // Adds typed or pasted text ("a, b"); an existing tag keeps its spelling, duplicates are dropped
  const commit = (next: string[]) => {
    const seen = new Set<string>();
    const list = next
      .flatMap((tag) => tagList(tag))
      .map((tag) => known.find((k) => sameKey(k.tag) === sameKey(tag))?.tag ?? tag)
      .filter((tag) => !seen.has(sameKey(tag)) && seen.add(sameKey(tag)));
    const added = list.filter((tag) => !chosen.some((c) => sameKey(c) === sameKey(tag)));
    const removed = chosen.filter((c) => !list.some((tag) => sameKey(c) === sameKey(tag)));
    const quoted = (tags: string[]) => tags.map((tag) => t('search.quoted', { text: tag })).join(', ');
    if (added.length) setAnnouncement(t('tagInput.added', { tags: quoted(added) }));
    else if (removed.length) setAnnouncement(t('tagInput.removed', { tags: quoted(removed) }));
    onChange(list.join(', '));
  };

  const addInput = (text = input) => {
    if (!text.trim()) return;
    commit([...chosen, text]);
    setInput('');
  };

  const filterOptions = (options: TagOption[], { inputValue }: { inputValue: string }): TagOption[] => {
    const typed = inputValue.trim();
    const shown = options.filter((o) => fold(o.tag).includes(fold(typed)));
    const exists = typed && [...known.map((k) => k.tag), ...chosen].some((tag) => sameKey(tag) === sameKey(typed));
    return typed && !exists && !typed.includes(',') ? [...shown, { tag: typed, isNew: true }] : shown;
  };

  return (
    <>
      <Autocomplete<TagOption, true, false, true>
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
          <Box component='li' key={key} {...props}>
            {o.isNew ? (
              t('tagInput.addNew', { tag: o.tag })
            ) : (
              <>
                {o.tag}
                <StyledTagOptionCount>({o.count})</StyledTagOptionCount>
              </>
            )}
          </Box>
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
      <StyledVisuallyHidden component='span' role='status'>
        {announcement}
      </StyledVisuallyHidden>
    </>
  );
};

export default TagInput;
