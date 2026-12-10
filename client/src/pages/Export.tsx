import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
import List from '@mui/material/List';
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
import type { ExportInfo } from '#shared/types.ts';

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
    <section className='export-page'>
      <Link to='/' className='back'>
        <ArrowLeft aria-hidden='true' size={18} />
        {t('notFound.home')}
      </Link>

      <header className='detail-head'>
        <Box className='detail-title-block'>
          <Typography variant='h1'>{t('exportPage.title')}</Typography>
          <Typography className='detail-date'>{t('exportPage.intro')}</Typography>
        </Box>
      </header>

      <Typography className='sr-only' role='status' aria-live='polite'>
        {announcement}
      </Typography>
      <Message>{error}</Message>

      {!info && !error && <Loading>{t('exportPage.calculating')}</Loading>}

      {info && (
        <Box className='export-stats' aria-label={t('exportPage.size')}>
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
        </Box>
      )}

      {info && info.entries === 0 && <Typography className='hint'>{t('exportPage.nothing')}</Typography>}

      {info && info.entries > 0 && !job && (
        <Box className='panel export-panel'>
          <Typography variant='h2'>{t('exportPage.contents')}</Typography>
          <List className='export-features'>
            <ListItem>
              <ListOrdered aria-hidden='true' size={18} />
              <Box component='span'>
                <Trans i18nKey='exportPage.featureToc' components={{ strong: <strong /> }} />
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
          </List>
          <Typography className='hint export-note'>{t('exportPage.note')}</Typography>
          <ButtonRow className='form-actions'>
            <Button
              variant='contained'
              startIcon={<Download aria-hidden='true' size={18} strokeWidth={2.5} />}
              onClick={begin}
              disabled={starting}
            >
              {starting ? t('exportPage.starting') : t('exportPage.create')}
            </Button>
          </ButtonRow>
        </Box>
      )}

      {showProgress && <ExportProgress job={job} onCancel={cancel} />}

      {job?.status === 'done' && (
        <Box className='panel export-panel export-result'>
          <Box className='export-result-icon' aria-hidden='true'>
            <CircleCheck size={30} />
          </Box>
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
          <Typography className='hint export-note'>{t('exportPage.kept')}</Typography>
        </Box>
      )}

      {(job?.status === 'cancelled' || job?.status === 'error') && (
        <Box className='panel export-panel'>
          <Message kind={job.status === 'error' ? 'error' : 'success'}>
            {job.status === 'error' && job.error ? serverErrorText({ code: job.error }) : t('exportPage.cancelled')}
          </Message>
          <ButtonRow>
            <Button variant='contained' startIcon={<RotateCcw aria-hidden='true' size={16} />} onClick={reset}>
              {t('common.back')}
            </Button>
          </ButtonRow>
        </Box>
      )}
    </section>
  );
};

export default Export;
