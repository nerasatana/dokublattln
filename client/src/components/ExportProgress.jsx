import { X } from 'lucide-react';
import { durationText, remainingText, stepText } from './exportTexts.js';
import ButtonRow from './ButtonRow.jsx';
import SecondaryButton from './SecondaryButton.jsx';
import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

export default function ExportProgress({ job, onCancel }) {
  const percent = Math.round((job.progress ?? 0) * 100);
  const remaining = remainingText(job);
  return (
    <Box className="panel export-panel export-progress" aria-busy="true">
      <Box className="export-animation" aria-hidden="true">
        <Box component="span" className="export-sheet sheet-1" />
        <Box component="span" className="export-sheet sheet-2" />
        <Box component="span" className="export-sheet sheet-3" />
        <Box component="span" className="export-stack" />
      </Box>

      <Typography variant="h2">PDF wird erstellt …</Typography>
      <Typography className="export-step">{stepText(job)}</Typography>

      <LinearProgress
        variant="determinate"
        value={percent}
        aria-label="Fortschritt des Exports"
        aria-valuetext={`${percent} Prozent. ${remaining}.`}
        className="export-bar"
      />

      <Stack direction="row" className="export-figures">
        <Box component="span" className="export-percent">
          {percent} %
        </Box>
        <Box component="span">{remaining}</Box>
        <Box component="span" className="export-elapsed">
          Bisher {durationText(job.elapsedMs)}
        </Box>
      </Stack>

      <Typography className="hint export-note">
        Du kannst die Seite offen lassen oder kurz woanders hinschauen – der Export läuft am Server weiter.
      </Typography>
      <ButtonRow className="form-actions">
        <SecondaryButton startIcon={<X aria-hidden="true" size={16} />} onClick={onCancel}>
          Abbrechen
        </SecondaryButton>
      </ButtonRow>
    </Box>
  );
}

export function ExportStat({ Icon, value, label, note }) {
  return (
    <Stack direction="row" className="export-stat">
      <Box component="span" className="export-stat-icon" aria-hidden="true">
        <Icon size={20} />
      </Box>
      <Box component="span" className="export-stat-text">
        <Box component="span" className="export-stat-value">
          {value}
        </Box>
        <Box component="span" className="export-stat-label">
          {label}
          {note && (
            <Box component="span" className="export-stat-note">
              {' '}
              · {note}
            </Box>
          )}
        </Box>
      </Box>
    </Stack>
  );
}
