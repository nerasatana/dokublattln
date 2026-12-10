import { useEffect, useRef, useState } from 'react';
import { cancelExport, exportFileUrl, loadExportStatus, startExport } from '../api.ts';
import i18n from '../i18n.ts';
import { errorMessage } from '../helpers.ts';
import type { ExportJob } from '#shared/types.ts';

const POLL_MS = 400;
// Even a very fast export shows the progress briefly, so the change of state stays understandable.
const MIN_PROGRESS_MS = 900;
const STORAGE_KEY = 'dokublattln-export-job';

const remember = (id: string | null) => {
  try {
    if (id) sessionStorage.setItem(STORAGE_KEY, id);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage blocked – then the page simply starts fresh */
  }
};
const remembered = () => {
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

/**
 * Starts the PDF export, polls its progress and downloads the file when it is done.
 * A running job survives a reload (sessionStorage). Errors go to onError.
 */
export const useExportJob = (onError: (message: string) => void) => {
  const [job, setJob] = useState<ExportJob | null>(null);
  const [starting, setStarting] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const shownSince = useRef(0);
  const downloadedId = useRef<string | null>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const id = remembered();
    if (id) {
      loadExportStatus(id)
        .then((j) => {
          if (j.status === 'done') downloadedId.current = j.id;
          shownSince.current = Date.now() - MIN_PROGRESS_MS;
          setJob(j);
        })
        .catch(() => remember(null));
    }
  }, []);

  const running = job?.status === 'running';
  const jobId = job?.id;
  useEffect(() => {
    if (!running || !jobId) return undefined;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await loadExportStatus(jobId);
        if (stopped) return;
        if (next.status === 'running') {
          setJob(next);
          timer = setTimeout(poll, POLL_MS);
          return;
        }
        if (next.status !== 'done') {
          setJob(next);
          return;
        }
        setJob({ ...next, status: 'running', phase: 'finish', progress: 1 });
        const wait = Math.max(MIN_PROGRESS_MS - (Date.now() - shownSince.current), 350);
        timer = setTimeout(() => !stopped && setJob(next), wait);
      } catch (err) {
        if (!stopped) {
          onError(errorMessage(err));
          setJob(null);
          remember(null);
        }
      }
    };
    timer = setTimeout(poll, POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
    // onError is a state setter and never changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, jobId]);

  const quarter = running ? Math.floor((job?.progress ?? 0) * 4) : -1;
  useEffect(() => {
    if (quarter > 0 && quarter < 4) setAnnouncement(i18n.t('export.percentDone', { percent: quarter * 25 }));
  }, [quarter]);

  useEffect(() => {
    if (job?.status !== 'done') return;
    resultHeading.current?.focus();
    setAnnouncement(i18n.t('export.doneAnnounce', { count: job.pages ?? 0 }));
    if (downloadedId.current === job.id) return;
    downloadedId.current = job.id;
    const a = document.createElement('a');
    a.href = exportFileUrl(job.id);
    a.download = '';
    document.body.append(a);
    a.click();
    a.remove();
  }, [job?.status, job?.id, job?.pages]);

  const begin = async () => {
    onError('');
    setStarting(true);
    try {
      const j = await startExport();
      shownSince.current = Date.now();
      remember(j.id);
      setAnnouncement(i18n.t('export.started'));
      setJob(j);
    } catch (err) {
      onError(errorMessage(err));
    } finally {
      setStarting(false);
    }
  };

  const cancel = async () => {
    try {
      if (job) await cancelExport(job.id);
    } catch {
      /* already finished or gone – the next poll shows the real state */
    }
  };

  const reset = () => {
    remember(null);
    setJob(null);
    setAnnouncement('');
  };

  return { job, starting, announcement, resultHeading, begin, cancel, reset };
};
