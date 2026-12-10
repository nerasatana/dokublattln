import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import { durationText, remainingText, stepText } from './exportTexts.ts';
import ButtonRow from './ButtonRow.tsx';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { ExportJob } from '#shared/types.ts';

const ExportProgress = ({ job, onCancel }: { job: ExportJob; onCancel: () => void }) => {
  const { t } = useTranslation();
  const percent = Math.round((job.progress ?? 0) * 100);
  const remaining = remainingText(job);
  return (
    <Box className='panel export-panel export-progress' aria-busy='true'>
      <Box className='export-animation' aria-hidden='true'>
        <Box component='span' className='export-sheet sheet-1' />
        <Box component='span' className='export-sheet sheet-2' />
        <Box component='span' className='export-sheet sheet-3' />
        <Box component='span' className='export-stack' />
      </Box>

      <Typography variant='h2'>{t('export.creating')}</Typography>
      <Typography className='export-step'>{stepText(job)}</Typography>

      <LinearProgress
        variant='determinate'
        value={percent}
        aria-label={t('export.progress')}
        aria-valuetext={`${percent} Prozent. ${remaining}.`}
        className='export-bar'
      />

      <Stack direction='row' className='export-figures'>
        <Box component='span' className='export-percent'>
          {t('export.percent', { percent })}
        </Box>
        <Box component='span'>{remaining}</Box>
        <Box component='span' className='export-elapsed'>
          {t('export.elapsed', { duration: durationText(job.elapsedMs) })}
        </Box>
      </Stack>

      <Typography className='hint export-note'>{t('export.keepsRunning')}</Typography>
      <ButtonRow className='form-actions'>
        <Button variant='outlined' color='inherit' startIcon={<X aria-hidden='true' size={16} />} onClick={onCancel}>
          {t('common.cancel')}
        </Button>
      </ButtonRow>
    </Box>
  );
};

export default ExportProgress;

interface ExportStatProps {
  Icon: LucideIcon;
  value: ReactNode;
  label: ReactNode;
  note?: ReactNode;
}

export const ExportStat = ({ Icon, value, label, note }: ExportStatProps) => {
  return (
    <Stack direction='row' className='export-stat'>
      <Box component='span' className='export-stat-icon' aria-hidden='true'>
        <Icon size={20} />
      </Box>
      <Box component='span' className='export-stat-text'>
        <Box component='span' className='export-stat-value'>
          {value}
        </Box>
        <Box component='span' className='export-stat-label'>
          {label}
          {note && (
            <Box component='span' className='export-stat-note'>
              {' '}
              · {note}
            </Box>
          )}
        </Box>
      </Box>
    </Stack>
  );
};
