import i18n from '../i18n.ts';
import type { ExportJob } from '#shared/types.ts';

const t = i18n.t.bind(i18n);

export const durationText = (ms: number): string => {
  const s = Math.max(1, Math.round(ms / 1000));
  if (s < 60) return t('export.seconds', { count: s });
  return t('export.minutes', { count: Math.round(s / 60) });
};

export const remainingText = (job: ExportJob): string => {
  if (job.phase === 'finish') return t('export.almostDone');
  if (job.progress < 0.03 || job.elapsedMs < 300) return t('export.estimating');
  const remaining = (job.elapsedMs * (1 - job.progress)) / job.progress;
  if (remaining < 3000) return t('export.almostDone');
  return t('export.remaining', { duration: durationText(remaining) });
};

export const stepText = (job: ExportJob): string => {
  if (job.phase === 'prepare') return t('export.stepPrepare');
  if (job.phase === 'finish') return t('export.stepFinish');
  return t('export.stepEntry', { current: Math.min(job.entriesDone + 1, job.entriesTotal), total: job.entriesTotal });
};
