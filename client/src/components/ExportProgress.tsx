import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import { durationText, remainingText, stepText } from './exportTexts.ts';
import StyledFormActions from './shared/StyledFormActions.tsx';
import StyledNote from './shared/StyledNote.tsx';
import {
  StyledExportAnimation,
  StyledExportBar,
  StyledExportFigures,
  StyledExportProgress,
  StyledExportStat,
  StyledExportStatIcon,
  StyledExportStatText,
  StyledExportStatValue,
  StyledExportStep,
} from './StyledExportProgress.tsx';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { ExportJob } from '#shared/types.ts';

const ExportProgress = ({ job, onCancel }: { job: ExportJob; onCancel: () => void }) => {
  const { t } = useTranslation();
  const percent = Math.round((job.progress ?? 0) * 100);
  const remaining = remainingText(job);
  return (
    <StyledExportProgress variant='outlined' aria-busy='true'>
      <StyledExportAnimation aria-hidden='true'>
        <Box component='span' />
        <Box component='span' />
        <Box component='span' />
        <Box component='span' />
      </StyledExportAnimation>

      <Typography variant='h2' gutterBottom>
        {t('export.creating')}
      </Typography>
      <StyledExportStep>{stepText(job)}</StyledExportStep>

      <StyledExportBar
        variant='determinate'
        value={percent}
        aria-label={t('export.progress')}
        aria-valuetext={`${percent} Prozent. ${remaining}.`}
      />

      <StyledExportFigures>
        <Box component='span'>{t('export.percent', { percent })}</Box>
        <Box component='span'>{remaining}</Box>
        <Box component='span'>{t('export.elapsed', { duration: durationText(job.elapsedMs) })}</Box>
      </StyledExportFigures>

      <StyledNote>{t('export.keepsRunning')}</StyledNote>
      <StyledFormActions centered>
        <Button variant='outlined' color='inherit' startIcon={<X aria-hidden='true' size={16} />} onClick={onCancel}>
          {t('common.cancel')}
        </Button>
      </StyledFormActions>
    </StyledExportProgress>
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
    <StyledExportStat>
      <StyledExportStatIcon aria-hidden='true'>
        <Icon size={20} />
      </StyledExportStatIcon>
      <StyledExportStatText>
        <StyledExportStatValue>{value}</StyledExportStatValue>
        <Box component='span'>
          {label}
          {note && <> · {note}</>}
        </Box>
      </StyledExportStatText>
    </StyledExportStat>
  );
};
