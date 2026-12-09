import { useEffect, useRef, useState } from 'react';
import { cancelExport, exportFileUrl, loadExportStatus, startExport } from '../api.js';
import i18n from '../i18n.js';

const POLL_MS = 400;
// Even a very fast export shows the progress briefly, so the change of state stays understandable.
const MIN_PROGRESS_MS = 900;
const STORAGE_KEY = 'dokublattln-export-job';

const remember = (id) => {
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
export function useExportJob(onError) {
  const [job, setJob] = useState(null);
  const [starting, setStarting] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const shownSince = useRef(0);
  const downloadedId = useRef(null);
  const resultHeading = useRef(null);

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
  useEffect(() => {
    if (!running) return undefined;
    let stopped = false;
    let timer;
    const poll = async () => {
      try {
        const next = await loadExportStatus(job.id);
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
          onError(err.message);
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
  }, [running, job?.id]);

  const quarter = running ? Math.floor((job.progress ?? 0) * 4) : -1;
  useEffect(() => {
    if (quarter > 0 && quarter < 4) setAnnouncement(i18n.t('export.percentDone', { percent: quarter * 25 }));
  }, [quarter]);

  useEffect(() => {
    if (job?.status !== 'done') return;
    resultHeading.current?.focus();
    setAnnouncement(i18n.t('export.doneAnnounce', { count: job.pages }));
    if (downloadedId.current === job.id) return;
    downloadedId.current = job.id;
    const a = document.createElement('a');
    a.href = exportFileUrl(job.id);
    a.download = '';
    document.body.append(a);
    a.click();
    a.remove();
  }, [job?.status, job?.id, job?.pages]);

  async function begin() {
    onError('');
    setStarting(true);
    try {
      const j = await startExport();
      shownSince.current = Date.now();
      remember(j.id);
      setAnnouncement(i18n.t('export.started'));
      setJob(j);
    } catch (err) {
      onError(err.message);
    } finally {
      setStarting(false);
    }
  }

  async function cancel() {
    try {
      await cancelExport(job.id);
    } catch {
      /* already finished or gone – the next poll shows the real state */
    }
  }

  function reset() {
    remember(null);
    setJob(null);
    setAnnouncement('');
  }

  return { job, starting, announcement, resultHeading, begin, cancel, reset };
}
