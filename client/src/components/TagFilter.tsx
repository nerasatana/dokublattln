import { useEffect, useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronsDownUp, ChevronsUpDown, Search, Tags } from 'lucide-react';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { loadTagGroups } from '../api.ts';
import { groupLabel, groupStyle } from '../tagGroupStyle.ts';
import type { TagGroup } from '#shared/types.ts';

const lower = (s: string) => s.toLocaleLowerCase('de');
const equalsIgnoreCase = (a: string, b: string) => lower(a) === lower(b);

const textButton = {
  minWidth: 0,
  px: '0.1rem',
  py: '0.3rem',
  borderRadius: 'var(--radius-tiny)',
  fontSize: 'var(--font-md)',
  lineHeight: 1.55,
  '& .MuiButton-startIcon': { mr: '0.4rem' },
  '& .MuiButton-endIcon': { ml: '0.4rem', mr: 0 },
};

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
interface TagFilterProps {
  selected: string[];
  onChange: (tags: string[]) => void;
}

export default function TagFilter({ selected, onChange }: TagFilterProps) {
  const { t } = useTranslation();
  const [groups, setGroups] = useState<TagGroup[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState(() => new Set<string>());
  const [query, setQuery] = useState('');
  const baseId = useId();

  useEffect(() => {
    // Tags without entries (added on the tag page) would find nothing
    loadTagGroups()
      .then((list) =>
        setGroups(
          list.map((g) => ({ ...g, tags: g.tags.filter((item) => item.count > 0) })).filter((g) => g.tags.length),
        ),
      )
      .catch(() => setGroups([]));
  }, []);

  const allTags = useMemo(() => groups.flatMap((g) => g.tags), [groups]);
  const isActive = (tag: string) => selected.some((a) => equalsIgnoreCase(a, tag));
  // Show the spelling used in the entries ("Checkliste") even if the URL says "checkliste"
  const displayName = (tag: string) => allTags.find((item) => equalsIgnoreCase(item.tag, tag))?.tag ?? tag;
  const toggle = (tag: string) =>
    onChange(isActive(tag) ? selected.filter((a) => !equalsIgnoreCase(a, tag)) : [...selected, tag]);

  function togglePanel() {
    if (!isOpen) {
      setOpenGroups(
        (prev) =>
          new Set([...prev, ...groups.filter((g) => g.tags.some((item) => isActive(item.tag))).map((g) => g.name)]),
      );
    }
    setIsOpen(!isOpen);
  }

  const searchText = lower(query.trim());
  const visibleGroups = searchText
    ? groups
        .map((g) => ({
          ...g,
          tags: lower(groupLabel(g)).includes(searchText)
            ? g.tags
            : g.tags.filter((item) => lower(item.tag).includes(searchText)),
        }))
        .filter((g) => g.tags.length)
    : groups;

  const allOpen = groups.length > 0 && groups.every((g) => openGroups.has(g.name));
  const toggleGroup = (name: string) =>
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
            {t('tagFilter.toggle')}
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
                  onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                  placeholder={t('tagFilter.searchPlaceholder')}
                  autoComplete="off"
                  slotProps={{
                    htmlInput: { 'aria-label': t('tagFilter.search') },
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
                    '& .MuiInputBase-root': { borderRadius: 'var(--radius-pill)', fontSize: 'var(--font-md)' },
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
                    sx={{ ...textButton, fontSize: 'var(--font-sm)', color: 'var(--primary-text)' }}
                  >
                    {allOpen ? t('tagFilter.collapseAll') : t('tagFilter.expandAll')}
                  </Button>
                )}
              </Stack>

              {visibleGroups.length === 0 ? (
                <Typography className="tag-empty">{t('tagFilter.noMatch', { query: query.trim() })}</Typography>
              ) : (
                <Box className="tag-groups">
                  {visibleGroups.map((g, i) => {
                    const open = Boolean(searchText) || openGroups.has(g.name);
                    const activeCount = g.tags.filter((item) => isActive(item.tag)).length;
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
                          <Box component="span" className={`tag-group-icon ${tone}`} aria-hidden="true">
                            <Icon size={18} />
                          </Box>
                          <Box component="span" className="tag-group-text">
                            <Box component="span" className="tag-group-name">
                              {groupLabel(g)}
                            </Box>
                            <Box component="span" className="tag-group-meta">
                              <Box component="span" className="tag-group-count">
                                {t('tags.count', { count: g.tags.length })}
                              </Box>
                              {activeCount > 0 && (
                                <Box component="span" className="tag-group-active">
                                  {t('tagFilter.selectedCount', { count: activeCount })}
                                </Box>
                              )}
                            </Box>
                          </Box>
                        </AccordionSummary>
                        <AccordionDetails sx={{ p: '0.4rem 0.9rem 0.95rem calc(0.9rem + 2.1rem + 0.75rem)' }}>
                          <Stack
                            direction="row"
                            className="chips"
                            role="group"
                            aria-label={t('tagFilter.groupLabel', { group: groupLabel(g) })}
                          >
                            {g.tags.map(({ tag, count }) => (
                              <Chip
                                key={tag}
                                size="small"
                                label={`${tag} (${count})`}
                                title={t('tags.entryCount', { count })}
                                variant={isActive(tag) ? 'filled' : 'outlined'}
                                color={isActive(tag) ? 'primary' : 'default'}
                                aria-pressed={isActive(tag)}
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

      {selected.length > 0 && (
        <Stack direction="row" className="active-tags">
          <Box component="span" className="active-tags-label">
            {t('tagFilter.selected')}
          </Box>
          {selected.map((tag) => (
            <Chip
              key={tag}
              color="primary"
              variant="outlined"
              label={displayName(tag)}
              onClick={() => toggle(tag)}
              onDelete={() => toggle(tag)}
              aria-label={t('tagFilter.remove', { tag: displayName(tag) })}
            />
          ))}
          {selected.length > 1 && (
            <Button
              variant="text"
              size="small"
              onClick={() => onChange([])}
              sx={{
                ...textButton,
                fontSize: 'var(--font-sm)',
                color: 'var(--primary-text)',
                textDecoration: 'underline',
              }}
            >
              {t('tagFilter.removeAll')}
            </Button>
          )}
        </Stack>
      )}
    </Box>
  );
}
