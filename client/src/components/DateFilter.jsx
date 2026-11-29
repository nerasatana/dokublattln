import { useId, useMemo, useState } from 'react';
import { CalendarRange, X } from 'lucide-react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import FilterChip from './FilterChip.jsx';
import FilterToggle from './FilterToggle.jsx';

// Days are local calendar days as "YYYY-MM-DD" – the format of <input type="date"> and of the URL.

const twoDigits = (n) => String(n).padStart(2, '0');
const toDay = (date) => `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;

/** A real day "YYYY-MM-DD" stays, anything else (e.g. typed into the URL) becomes '' */
export function validDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return '';
  const date = new Date(`${value}T00:00`);
  return !Number.isNaN(date.getTime()) && toDay(date) === value ? value : '';
}

const formatDay = (day) =>
  new Date(`${day}T00:00`).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** "ab 01.11.2026", "bis …", "zwischen … und …", "am …" – for texts like "Erstellt ab 01.11.2026" */
export function periodText(from, to) {
  if (from && to) return from === to ? `am ${formatDay(from)}` : `zwischen ${formatDay(from)} und ${formatDay(to)}`;
  if (from) return `ab ${formatDay(from)}`;
  if (to) return `bis ${formatDay(to)}`;
  return '';
}

/** Short form for the chip of the active period: "01.11.2026 – 28.11.2026", "ab …", "bis …" */
function periodLabel(from, to) {
  if (from && to) return from === to ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`;
  return periodText(from, to);
}

/** Quick choices, counted back from today; open-ended, so newer entries always count */
export function presets(today = new Date()) {
  const daysAgo = (n) => toDay(new Date(today.getFullYear(), today.getMonth(), today.getDate() - n));
  return [
    { label: 'Letzte 7 Tage', from: daysAgo(6) },
    { label: 'Letzte 30 Tage', from: daysAgo(29) },
    {
      label: 'Letzte 12 Monate',
      from: toDay(new Date(today.getFullYear() - 1, today.getMonth(), today.getDate() + 1)),
    },
    { label: 'Dieses Jahr', from: `${today.getFullYear()}-01-01` },
  ];
}

const dateFieldSx = { width: '11.5rem', '& .MuiInputBase-root': { borderRadius: 'var(--radius-small)' } };

/** Filter by creation day. onChange({ from, to }) – '' means open. */
export default function DateFilter({ from, to, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const baseId = useId();
  const choices = useMemo(() => presets(), []);
  const reversed = Boolean(from && to && from > to);

  return (
    <Box sx={{ display: 'grid', gap: '0.6rem', justifyItems: 'start', minWidth: 0 }}>
      <FilterToggle
        Icon={CalendarRange}
        label="Nach Datum filtern"
        isOpen={isOpen}
        panelId={`${baseId}-panel`}
        onClick={() => setIsOpen(!isOpen)}
      />

      {isOpen && (
        <Box id={`${baseId}-panel`} className="date-panel">
          <Stack direction="row" className="chips" role="group" aria-label="Zeitraum schnell wählen">
            {choices.map((p) => (
              <FilterChip
                key={p.label}
                size="small"
                label={p.label}
                pressed={from === p.from && !to}
                onClick={() => onChange(from === p.from && !to ? { from: '', to: '' } : { from: p.from, to: '' })}
              />
            ))}
          </Stack>
          <Stack direction="row" className="date-fields" role="group" aria-label="Erstellt im Zeitraum">
            <TextField
              type="date"
              size="small"
              label="Erstellt von"
              value={from}
              onChange={(e) => onChange({ from: validDay(e.target.value), to })}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: to || undefined } }}
              sx={dateFieldSx}
            />
            <TextField
              type="date"
              size="small"
              label="bis"
              value={to}
              onChange={(e) => onChange({ from, to: validDay(e.target.value) })}
              error={reversed}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: from || undefined } }}
              sx={dateFieldSx}
            />
          </Stack>
          {reversed && (
            <Typography className="hint" role="alert" sx={{ m: 0, color: 'var(--danger)' }}>
              Das Enddatum liegt vor dem Anfangsdatum – so kann es keine Treffer geben.
            </Typography>
          )}
        </Box>
      )}

      {/* The active period BELOW the filter, like the selected tags */}
      {(from || to) && (
        <Stack direction="row" className="active-tags">
          <span className="active-tags-label">Zeitraum:</span>
          <FilterChip
            remove
            label={periodLabel(from, to)}
            endIcon={<X aria-hidden="true" size={14} />}
            onClick={() => onChange({ from: '', to: '' })}
            aria-label={`Zeitraum-Filter „Erstellt ${periodText(from, to)}“ entfernen`}
          />
        </Stack>
      )}
    </Box>
  );
}
