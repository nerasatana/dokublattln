import { useEffect, useId, useMemo, useState } from 'react';
import {
  Building,
  CalendarDays,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  FileText,
  FlaskConical,
  Pill,
  ReceiptText,
  Search,
  ShieldCheck,
  Stethoscope,
  Syringe,
  Tag,
  Tags,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { loadTagGroups } from '../api.js';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// Group icons by name from data/tag-groups.yaml; the tone reuses the category colors.
const GROUP_ICONS = {
  receipt: { Icon: ReceiptText, tone: 'tone-orange' },
  flask: { Icon: FlaskConical, tone: 'tone-violet' },
  syringe: { Icon: Syringe, tone: 'tone-green' },
  pill: { Icon: Pill, tone: 'tone-red' },
  stethoscope: { Icon: Stethoscope, tone: 'tone-blue' },
  building: { Icon: Building, tone: 'tone-orange' },
  file: { Icon: FileText, tone: 'tone-violet' },
  wrench: { Icon: Wrench, tone: 'tone-blue' },
  calendar: { Icon: CalendarDays, tone: 'tone-green' },
  users: { Icon: Users, tone: 'tone-blue' },
  shield: { Icon: ShieldCheck, tone: 'tone-green' },
  tag: { Icon: Tag, tone: 'tone-gray' },
};
const groupStyle = (icon) => GROUP_ICONS[icon] ?? GROUP_ICONS.tag;

const lower = (s) => s.toLocaleLowerCase('de');
const equalsIgnoreCase = (a, b) => lower(a) === lower(b);

/** Several tags = OR: the entry needs at least one of them. */
export default function TagFilter({ selected, onChange }) {
  const [groups, setGroups] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState(() => new Set());
  const [query, setQuery] = useState('');
  const baseId = useId();

  useEffect(() => {
    loadTagGroups()
      .then(setGroups)
      .catch(() => setGroups([])); // the page works without the tag list too
  }, []);

  const allTags = useMemo(() => groups.flatMap((g) => g.tags), [groups]);
  const isActive = (tag) => selected.some((a) => equalsIgnoreCase(a, tag));
  // Show the spelling used in the entries ("Checkliste") even if the URL says "checkliste"
  const displayName = (tag) => allTags.find((t) => equalsIgnoreCase(t.tag, tag))?.tag ?? tag;
  const toggle = (tag) =>
    onChange(isActive(tag) ? selected.filter((a) => !equalsIgnoreCase(a, tag)) : [...selected, tag]);

  // When opening the panel: groups with selected tags start open
  function togglePanel() {
    if (!isOpen) {
      setOpenGroups(
        (prev) => new Set([...prev, ...groups.filter((g) => g.tags.some((t) => isActive(t.tag))).map((g) => g.name)]),
      );
    }
    setIsOpen(!isOpen);
  }

  const searchText = lower(query.trim());
  const visibleGroups = searchText
    ? groups
        .map((g) => ({
          ...g,
          tags: lower(g.name).includes(searchText) ? g.tags : g.tags.filter((t) => lower(t.tag).includes(searchText)),
        }))
        .filter((g) => g.tags.length)
    : groups;

  const allOpen = groups.length > 0 && groups.every((g) => openGroups.has(g.name));
  const toggleGroup = (name) =>
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  if (allTags.length === 0 && selected.length === 0) return null;

  return (
    <Box className="tag-filter">
      {allTags.length > 0 && (
        <>
          <button
            type="button"
            className="tag-toggle"
            aria-expanded={isOpen}
            aria-controls={`${baseId}-panel`}
            onClick={togglePanel}
          >
            <Tags aria-hidden="true" size={16} />
            Nach Tags filtern
            <span className="tag-toggle-count">({allTags.length})</span>
            <ChevronDown aria-hidden="true" size={16} className={isOpen ? 'chevron open' : 'chevron'} />
          </button>

          {isOpen && (
            <Box id={`${baseId}-panel`} className="tag-panel">
              <Stack direction="row" className="tag-panel-bar">
                <Box className="tag-search">
                  <Search aria-hidden="true" size={16} className="tag-search-icon" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    // Enter must not submit the surrounding search form
                    onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                    placeholder="Tags durchsuchen …"
                    aria-label="Tags durchsuchen"
                    autoComplete="off"
                  />
                </Box>
                {!searchText && (
                  <button
                    type="button"
                    className="btn-link small tag-expand-all"
                    onClick={() => setOpenGroups(allOpen ? new Set() : new Set(groups.map((g) => g.name)))}
                  >
                    {allOpen ? (
                      <ChevronsDownUp aria-hidden="true" size={16} />
                    ) : (
                      <ChevronsUpDown aria-hidden="true" size={16} />
                    )}
                    {allOpen ? 'Alle zuklappen' : 'Alle aufklappen'}
                  </button>
                )}
              </Stack>

              {visibleGroups.length === 0 ? (
                <Typography variant="body1" className="tag-empty">Kein Tag passt zu „{query.trim()}“.</Typography>
              ) : (
                <List className="tag-groups">
                  {visibleGroups.map((g, i) => {
                    // While searching, every group with matches is open
                    const open = Boolean(searchText) || openGroups.has(g.name);
                    const activeCount = g.tags.filter((t) => isActive(t.tag)).length;
                    const { Icon, tone } = groupStyle(g.icon);
                    const bodyId = `${baseId}-group-${i}`;
                    return (
                      <ListItem key={g.name} className={open ? 'tag-group open' : 'tag-group'}>
                        <button
                          type="button"
                          className="tag-group-head"
                          aria-expanded={open}
                          aria-controls={bodyId}
                          disabled={Boolean(searchText)}
                          onClick={() => toggleGroup(g.name)}
                        >
                          <span className={`tag-group-icon ${tone}`} aria-hidden="true">
                            <Icon size={18} />
                          </span>
                          <span className="tag-group-text">
                            <span className="tag-group-name">{g.name}</span>
                            <span className="tag-group-meta">
                              <span className="tag-group-count">
                                {g.tags.length} {g.tags.length === 1 ? 'Tag' : 'Tags'}
                              </span>
                              {activeCount > 0 && (
                                <span className="tag-group-active">{activeCount} ausgewählt</span>
                              )}
                            </span>
                          </span>
                          {!searchText && (
                            <ChevronDown aria-hidden="true" size={18} className={open ? 'chevron open' : 'chevron'} />
                          )}
                        </button>
                        {open && (
                          <Box id={bodyId} className="tag-group-body">
                            <Stack direction="row" className="chips" role="group" aria-label={`Tags: ${g.name}`}>
                              {g.tags.map(({ tag, count }) => (
                                <button
                                  key={tag}
                                  type="button"
                                  className="chip chip-tag"
                                  aria-pressed={isActive(tag)}
                                  onClick={() => toggle(tag)}
                                >
                                  {tag}
                                  <span
                                    className="chip-count"
                                    aria-label={`${count} ${count === 1 ? 'Eintrag' : 'Einträge'}`}
                                  >
                                    {count}
                                  </span>
                                </button>
                              ))}
                            </Stack>
                          </Box>
                        )}
                      </ListItem>
                    );
                  })}
                </List>
              )}
            </Box>
          )}
        </>
      )}

      {/* Selected tags BELOW the filter so nothing above jumps when clicking */}
      {selected.length > 0 && (
        <Stack direction="row" className="active-tags">
          <span className="active-tags-label">Ausgewählt:</span>
          {selected.map((tag) => (
            <button
              key={tag}
              type="button"
              className="chip chip-remove"
              onClick={() => toggle(tag)}
              aria-label={`Tag-Filter „${displayName(tag)}“ entfernen`}
            >
              {displayName(tag)}
              <X aria-hidden="true" size={14} />
            </button>
          ))}
          {selected.length > 1 && (
            <button type="button" className="btn-link small" onClick={() => onChange([])}>
              Alle entfernen
            </button>
          )}
        </Stack>
      )}
    </Box>
  );
}
