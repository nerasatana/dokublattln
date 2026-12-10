import { useEffect, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Bookmark,
  CircleCheck,
  Download,
  FileStack,
  FileText,
  HardDrive,
  ListOrdered,
  RotateCcw,
} from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import { exportFileUrl, loadExportInfo, serverErrorText } from '../api.ts';
import { errorMessage, formatSize, usePageTitle } from '../helpers.ts';
import Loading from '../components/Loading.tsx';
import Message from '../components/Message.tsx';
import ExportProgress, { ExportStat } from '../components/ExportProgress.tsx';
import { durationText } from '../components/exportTexts.ts';
import { currentLocale } from '../i18n.ts';
import { useExportJob } from '../components/useExportJob.ts';
import ButtonRow from '../components/ButtonRow.tsx';
import StyledFormActions from '../components/shared/StyledFormActions.tsx';
import type { ExportInfo } from '#shared/types.ts';
import StyledBackLink from '../components/shared/StyledBackLink.tsx';
import StyledNote from '../components/shared/StyledNote.tsx';
import { StyledPageHead, StyledPageTitleBlock } from '../components/shared/StyledPageHead.tsx';
import { StyledPanel } from '../components/shared/StyledPanel.tsx';
import StyledVisuallyHidden from '../components/shared/StyledVisuallyHidden.tsx';
import { StyledExportFeatures, StyledExportResult, StyledExportStats } from './StyledExport.tsx';

const Export = () => {
  const { t } = useTranslation();
  usePageTitle(t('exportPage.title'));
  const [info, setInfo] = useState<ExportInfo | null>(null);
  const [error, setError] = useState('');
  const { job, starting, announcement, resultHeading, begin, cancel, reset } = useExportJob(setError);

  useEffect(() => {
    loadExportInfo()
      .then(setInfo)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  const showProgress = job?.status === 'running';

  return (
    <Box component='section'>
      <StyledBackLink to='/'>
        <ArrowLeft aria-hidden='true' size={18} />
        {t('notFound.home')}
      </StyledBackLink>

      <StyledPageHead>
        <StyledPageTitleBlock>
          <Typography variant='h1'>{t('exportPage.title')}</Typography>
          <Typography color='text.secondary'>{t('exportPage.intro')}</Typography>
        </StyledPageTitleBlock>
      </StyledPageHead>

      <StyledVisuallyHidden role='status' aria-live='polite'>
        {announcement}
      </StyledVisuallyHidden>
      <Message>{error}</Message>

      {!info && !error && <Loading>{t('exportPage.calculating')}</Loading>}

      {info && (
        <StyledExportStats aria-label={t('exportPage.size')}>
          <ExportStat
            Icon={FileStack}
            value={info.entries.toLocaleString(currentLocale())}
            label={t('exportPage.entries', { count: info.entries })}
          />
          <ExportStat
            Icon={FileText}
            value={info.pages.toLocaleString(currentLocale())}
            label={t('exportPage.pages', { count: info.pages })}
            note={t('exportPage.tocPages', { count: info.tocPages })}
          />
          <ExportStat
            Icon={HardDrive}
            value={t('exportPage.approx', { size: formatSize(info.estimatedBytes) })}
            label={t('exportPage.fileSize')}
            note={t('exportPage.fileSizeNote')}
          />
        </StyledExportStats>
      )}

      {info && info.entries === 0 && <Typography color='text.secondary'>{t('exportPage.nothing')}</Typography>}

      {info && info.entries > 0 && !job && (
        <StyledPanel variant='outlined'>
          <Typography variant='h2'>{t('exportPage.contents')}</Typography>
          <StyledExportFeatures>
            <ListItem>
              <ListOrdered aria-hidden='true' size={18} />
              <Box component='span'>
                <Trans i18nKey='exportPage.featureToc' components={{ strong: <Box component='strong' /> }} />
              </Box>
            </ListItem>
            <ListItem>
              <FileText aria-hidden='true' size={18} />
              <Box component='span'>{t('exportPage.featureEntries')}</Box>
            </ListItem>
            <ListItem>
              <Bookmark aria-hidden='true' size={18} />
              <Box component='span'>{t('exportPage.featureBookmarks')}</Box>
            </ListItem>
          </StyledExportFeatures>
          <StyledNote>{t('exportPage.note')}</StyledNote>
          <StyledFormActions>
            <Button
              variant='contained'
              startIcon={<Download aria-hidden='true' size={18} strokeWidth={2.5} />}
              onClick={begin}
              disabled={starting}
            >
              {starting ? t('exportPage.starting') : t('exportPage.create')}
            </Button>
          </StyledFormActions>
        </StyledPanel>
      )}

      {showProgress && <ExportProgress job={job} onCancel={cancel} />}

      {job?.status === 'done' && (
        <StyledExportResult variant='outlined'>
          <CircleCheck aria-hidden='true' size={40} />
          <Typography variant='h2' ref={resultHeading} tabIndex={-1}>
            {t('exportPage.done')}
          </Typography>
          <Typography>
            {t('exportPage.doneText', {
              entries: t('exportPage.entryCount', { count: job.entriesTotal }),
              pages: t('exportPage.pageCount', { count: job.pages }),
              size: formatSize(job.bytes),
              duration: durationText(job.elapsedMs),
            })}
          </Typography>
          <ButtonRow>
            <Button
              variant='contained'
              href={exportFileUrl(job.id)}
              download
              startIcon={<Download aria-hidden='true' size={18} strokeWidth={2.5} />}
            >
              {t('exportPage.download')}
            </Button>
            <Button
              variant='outlined'
              color='inherit'
              startIcon={<RotateCcw aria-hidden='true' size={16} />}
              onClick={reset}
            >
              {t('exportPage.again')}
            </Button>
          </ButtonRow>
          <StyledNote>{t('exportPage.kept')}</StyledNote>
        </StyledExportResult>
      )}

      {(job?.status === 'cancelled' || job?.status === 'error') && (
        <StyledPanel variant='outlined'>
          <Message kind={job.status === 'error' ? 'error' : 'success'}>
            {job.status === 'error' && job.error ? serverErrorText({ code: job.error }) : t('exportPage.cancelled')}
          </Message>
          <ButtonRow>
            <Button variant='contained' startIcon={<RotateCcw aria-hidden='true' size={16} />} onClick={reset}>
              {t('common.back')}
            </Button>
          </ButtonRow>
        </StyledPanel>
      )}
    </Box>
  );
};

export default Export;
