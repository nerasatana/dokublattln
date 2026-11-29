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
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { loadTagGroups } from '../api.js';
import FilterChip from './FilterChip.jsx';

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

// Small text buttons ("Alle aufklappen", "Alle entfernen", the panel toggle): no frame, no shadow
const textButton = {
  minWidth: 0,
  px: '0.1rem',
  py: '0.3rem',
  borderRadius: '4px',
  fontSize: '0.92rem',
  lineHeight: 1.55,
  '& .MuiButton-startIcon': { mr: '0.4rem' },
  '& .MuiButton-endIcon': { ml: '0.4rem', mr: 0 },
};

// One parent group as an accordion row (layout of the former .tag-group / .tag-group-head / .tag-group-body)
const groupSx = {
  background: 'none',
  color: 'var(--text)',
  borderRadius: 0,
  '&::before': { display: 'none' },
  '& + &': { borderTop: '1px solid var(--border)' },
  '&.Mui-expanded': { background: 'var(--surface-2)' },
  '&.Mui-disabled': { background: 'var(--surface-2)' },
  '& .MuiAccordionSummary-root': { px: '0.9rem', py: '0.65rem', minHeight: 0 },
  '& .MuiAccordionSummary-root:hover:not(.Mui-disabled)': { background: 'var(--surface-2)' },
  '& .MuiAccordionSummary-root.Mui-disabled': { opacity: 1 },
  '& .MuiAccordionSummary-content': { m: 0, alignItems: 'center', gap: '0.75rem', minWidth: 0 },
  '& .MuiAccordionSummary-expandIconWrapper': { color: 'var(--text-muted)' },
};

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
          <Button
            variant="text"
            aria-expanded={isOpen}
            aria-controls={`${baseId}-panel`}
            onClick={togglePanel}
            startIcon={<Tags aria-hidden="true" size={16} />}
            endIcon={<ChevronDown aria-hidden="true" size={16} className={isOpen ? 'chevron open' : 'chevron'} />}
            sx={{
              ...textButton,
              color: 'var(--text-muted)',
              '&:hover': { color: 'var(--primary-text)', background: 'none' },
            }}
          >
            Nach Tags filtern
            <Box component="span" sx={{ fontWeight: 400, ml: '0.4rem' }}>
              ({allTags.length})
            </Box>
          </Button>

          {isOpen && (
            <Box id={`${baseId}-panel`} className="tag-panel">
              <Stack direction="row" className="tag-panel-bar">
                <TextField
                  type="search"
                  size="small"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  // Enter must not submit the surrounding search form
                  onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                  placeholder="Tags durchsuchen …"
                  autoComplete="off"
                  slotProps={{
                    htmlInput: { 'aria-label': 'Tags durchsuchen' },
                    input: {
                      startAdornment: (
                        <InputAdornment position="start" sx={{ color: 'var(--text-muted)' }}>
                          <Search aria-hidden="true" size={16} />
                        </InputAdornment>
                      ),
                    },
                  }}
                  sx={{
                    flex: '1 1 240px',
                    maxWidth: 360,
                    '& .MuiInputBase-root': { borderRadius: '999px', fontSize: '0.95rem' },
                  }}
                />
                {!searchText && (
                  <Button
                    variant="text"
                    size="small"
                    onClick={() => setOpenGroups(allOpen ? new Set() : new Set(groups.map((g) => g.name)))}
                    startIcon={
                      allOpen ? (
                        <ChevronsDownUp aria-hidden="true" size={16} />
                      ) : (
                        <ChevronsUpDown aria-hidden="true" size={16} />
                      )
                    }
                    sx={{ ...textButton, fontSize: '0.88rem', color: 'var(--primary-text)' }}
                  >
                    {allOpen ? 'Alle zuklappen' : 'Alle aufklappen'}
                  </Button>
                )}
              </Stack>

              {visibleGroups.length === 0 ? (
                <Typography className="tag-empty">Kein Tag passt zu „{query.trim()}“.</Typography>
              ) : (
                <Box className="tag-groups">
                  {visibleGroups.map((g, i) => {
                    // While searching, every group with matches is open (and cannot be closed)
                    const open = Boolean(searchText) || openGroups.has(g.name);
                    const activeCount = g.tags.filter((t) => isActive(t.tag)).length;
                    const { Icon, tone } = groupStyle(g.icon);
                    const headId = `${baseId}-head-${i}`;
                    const bodyId = `${baseId}-group-${i}`;
                    return (
                      <Accordion
                        key={g.name}
                        expanded={open}
                        onChange={() => toggleGroup(g.name)}
                        disabled={Boolean(searchText)}
                        disableGutters
                        elevation={0}
                        square
                        slotProps={{ region: { id: bodyId, 'aria-labelledby': headId }, transition: { timeout: 0 } }}
                        sx={groupSx}
                      >
                        <AccordionSummary
                          id={headId}
                          aria-controls={bodyId}
                          expandIcon={searchText ? null : <ChevronDown aria-hidden="true" size={18} />}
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
                              {activeCount > 0 && <span className="tag-group-active">{activeCount} ausgewählt</span>}
                            </span>
                          </span>
                        </AccordionSummary>
                        <AccordionDetails sx={{ p: '0.4rem 0.9rem 0.95rem calc(0.9rem + 2.1rem + 0.75rem)' }}>
                          <Stack direction="row" className="chips" role="group" aria-label={`Tags: ${g.name}`}>
                            {g.tags.map(({ tag, count }) => (
                              <FilterChip
                                key={tag}
                                size="small"
                                label={tag}
                                count={count}
                                countLabel={`${count} ${count === 1 ? 'Eintrag' : 'Einträge'}`}
                                pressed={isActive(tag)}
                                onClick={() => toggle(tag)}
                              />
                            ))}
                          </Stack>
                        </AccordionDetails>
                      </Accordion>
                    );
                  })}
                </Box>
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
            <FilterChip
              key={tag}
              remove
              label={displayName(tag)}
              endIcon={<X aria-hidden="true" size={14} />}
              onClick={() => toggle(tag)}
              aria-label={`Tag-Filter „${displayName(tag)}“ entfernen`}
            />
          ))}
          {selected.length > 1 && (
            <Button
              variant="text"
              size="small"
              onClick={() => onChange([])}
              sx={{ ...textButton, fontSize: '0.88rem', color: 'var(--primary-text)', textDecoration: 'underline' }}
            >
              Alle entfernen
            </Button>
          )}
        </Stack>
      )}
    </Box>
  );
}
