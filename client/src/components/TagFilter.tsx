import { useEffect, useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronsDownUp, ChevronsUpDown, Search, Tags } from 'lucide-react';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import InputAdornment from '@mui/material/InputAdornment';
import { loadTagGroups } from '../api.ts';
import { groupLabel, groupStyle } from '../tagGroupStyle.ts';
import type { TagGroup } from '#shared/types.ts';
import StyledChipRow from './shared/StyledChipRow.tsx';
import StyledToneIcon from './shared/StyledToneIcon.tsx';
import {
  StyledActiveTags,
  StyledActiveTagsLabel,
  StyledChevron,
  StyledTagEmpty,
  StyledTagFilter,
  StyledTagGroup,
  StyledTagGroupDetails,
  StyledTagGroupMeta,
  StyledTagGroupText,
  StyledTagPanel,
  StyledTagPanelBar,
  StyledTagSearch,
  StyledTagToggle,
  StyledTagTotal,
} from './StyledTagFilter.tsx';

const lower = (s: string) => s.toLocaleLowerCase('de');
const equalsIgnoreCase = (a: string, b: string) => lower(a) === lower(b);

/** Several tags = OR: the entry needs at least one of them. */
interface TagFilterProps {
  selected: string[];
  onChange: (tags: string[]) => void;
}

const TagFilter = ({ selected, onChange }: TagFilterProps) => {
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

  const togglePanel = () => {
    if (!isOpen) {
      setOpenGroups(
        (prev) =>
          new Set([...prev, ...groups.filter((g) => g.tags.some((item) => isActive(item.tag))).map((g) => g.name)]),
      );
    }
    setIsOpen(!isOpen);
  };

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
    <StyledTagFilter>
      {allTags.length > 0 && (
        <>
          <StyledTagToggle
            variant='text'
            aria-expanded={isOpen}
            aria-controls={`${baseId}-panel`}
            onClick={togglePanel}
            startIcon={<Tags aria-hidden='true' size={16} />}
            endIcon={<StyledChevron aria-hidden='true' size={16} open={isOpen} />}
          >
            {t('tagFilter.toggle')}
            <StyledTagTotal>({allTags.length})</StyledTagTotal>
          </StyledTagToggle>

          {isOpen && (
            <StyledTagPanel id={`${baseId}-panel`} variant='outlined'>
              <StyledTagPanelBar>
                <StyledTagSearch
                  type='search'
                  size='small'
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                  placeholder={t('tagFilter.searchPlaceholder')}
                  autoComplete='off'
                  slotProps={{
                    htmlInput: { 'aria-label': t('tagFilter.search') },
                    input: {
                      startAdornment: (
                        <InputAdornment position='start'>
                          <Search aria-hidden='true' size={16} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                {!searchText && (
                  <Button
                    variant='text'
                    size='small'
                    onClick={() => setOpenGroups(allOpen ? new Set() : new Set(groups.map((g) => g.name)))}
                    startIcon={
                      allOpen ? (
                        <ChevronsDownUp aria-hidden='true' size={16} />
                      ) : (
                        <ChevronsUpDown aria-hidden='true' size={16} />
                      )
                    }
                  >
                    {allOpen ? t('tagFilter.collapseAll') : t('tagFilter.expandAll')}
                  </Button>
                )}
              </StyledTagPanelBar>

              {visibleGroups.length === 0 ? (
                <StyledTagEmpty>{t('tagFilter.noMatch', { query: query.trim() })}</StyledTagEmpty>
              ) : (
                <Box>
                  {visibleGroups.map((g, i) => {
                    const open = Boolean(searchText) || openGroups.has(g.name);
                    const activeCount = g.tags.filter((item) => isActive(item.tag)).length;
                    const { Icon, tone } = groupStyle(g.icon);
                    const headId = `${baseId}-head-${i}`;
                    const bodyId = `${baseId}-group-${i}`;
                    return (
                      <StyledTagGroup
                        key={g.name}
                        expanded={open}
                        onChange={() => toggleGroup(g.name)}
                        disabled={Boolean(searchText)}
                        disableGutters
                        elevation={0}
                        square
                        slotProps={{ region: { id: bodyId, 'aria-labelledby': headId }, transition: { timeout: 0 } }}
                      >
                        <AccordionSummary
                          id={headId}
                          aria-controls={bodyId}
                          expandIcon={searchText ? null : <ChevronDown aria-hidden='true' size={18} />}
                        >
                          <StyledToneIcon className={tone} aria-hidden='true'>
                            <Icon size={18} />
                          </StyledToneIcon>
                          <StyledTagGroupText>
                            {groupLabel(g)}
                            <StyledTagGroupMeta>
                              {t('tags.count', { count: g.tags.length })}
                              {activeCount > 0 && (
                                <Chip
                                  size='small'
                                  color='primary'
                                  label={t('tagFilter.selectedCount', { count: activeCount })}
                                />
                              )}
                            </StyledTagGroupMeta>
                          </StyledTagGroupText>
                        </AccordionSummary>
                        <StyledTagGroupDetails>
                          <StyledChipRow role='group' aria-label={t('tagFilter.groupLabel', { group: groupLabel(g) })}>
                            {g.tags.map(({ tag, count }) => (
                              <Chip
                                key={tag}
                                label={`${tag} (${count})`}
                                title={t('tags.entryCount', { count })}
                                variant={isActive(tag) ? 'filled' : 'outlined'}
                                color={isActive(tag) ? 'primary' : 'default'}
                                aria-pressed={isActive(tag)}
                                onClick={() => toggle(tag)}
                              />
                            ))}
                          </StyledChipRow>
                        </StyledTagGroupDetails>
                      </StyledTagGroup>
                    );
                  })}
                </Box>
              )}
            </StyledTagPanel>
          )}
        </>
      )}

      {selected.length > 0 && (
        <StyledActiveTags>
          <StyledActiveTagsLabel>{t('tagFilter.selected')}</StyledActiveTagsLabel>
          {selected.map((tag) => (
            <Chip
              key={tag}
              color='primary'
              variant='outlined'
              label={displayName(tag)}
              onClick={() => toggle(tag)}
              onDelete={() => toggle(tag)}
              aria-label={t('tagFilter.remove', { tag: displayName(tag) })}
            />
          ))}
          {selected.length > 1 && (
            <Button variant='text' size='small' onClick={() => onChange([])}>
              {t('tagFilter.removeAll')}
            </Button>
          )}
        </StyledActiveTags>
      )}
    </StyledTagFilter>
  );
};

export default TagFilter;
