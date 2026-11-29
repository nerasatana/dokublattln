import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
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
  X,
} from 'lucide-react';
import { cancelExport, exportFileUrl, loadExportInfo, loadExportStatus, startExport } from '../api.js';
import { formatSize, usePageTitle } from '../helpers.js';
import Loading from '../components/Loading.jsx';
import Message from '../components/Message.jsx';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ButtonRow from '../components/ButtonRow.jsx';
import Button from '@mui/material/Button';
import LinearProgress from '@mui/material/LinearProgress';

// Progress bar of the export: thick, round, striped and moving (keyframes export-stripes in styles.css)
const EXPORT_BAR_SX = {
  height: '0.85rem',
  borderRadius: '999px',
  background: 'var(--primary-soft)',
  border: '1px solid var(--border-strong)', // track edge ≥ 3:1
  '& .MuiLinearProgress-bar': {
    borderRadius: 'inherit',
    backgroundColor: 'var(--primary)',
    backgroundImage: 'repeating-linear-gradient(-45deg, rgb(255 255 255 / 0.18) 0 10px, transparent 10px 20px)',
    backgroundSize: '28px 28px',
    transition: 'transform 0.4s ease-out',
    animation: 'export-stripes 0.9s linear infinite', // keyframes in styles.css
  },
};
import SecondaryButton from '../components/SecondaryButton.jsx';

const POLL_MS = 400;
// Even a very fast export shows the progress briefly, so the change of state stays understandable.
const MIN_PROGRESS_MS = 900;
// Survives a page change: coming back shows the running or finished export again.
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

const plural = (n, one, many) => `${n.toLocaleString('de-DE')} ${n === 1 ? one : many}`;

function durationText(ms) {
  const s = Math.max(1, Math.round(ms / 1000));
  if (s < 60) return plural(s, 'Sekunde', 'Sekunden');
  return plural(Math.round(s / 60), 'Minute', 'Minuten');
}

/** Remaining time from the progress so far; null while there is too little to go on. */
function remainingText(job) {
  if (job.phase === 'finish') return 'Gleich fertig';
  if (job.progress < 0.03 || job.elapsedMs < 300) return 'Restzeit wird berechnet …';
  const remaining = (job.elapsedMs * (1 - job.progress)) / job.progress;
  if (remaining < 3000) return 'Gleich fertig';
  return `Noch etwa ${durationText(remaining)}`;
}

function stepText(job) {
  if (job.phase === 'prepare') return 'Einträge und Fotos werden gesammelt …';
  if (job.phase === 'finish') return 'Inhaltsverzeichnis und Seitenzahlen werden eingetragen, Datei wird gespeichert …';
  return `Eintrag ${Math.min(job.entriesDone + 1, job.entriesTotal)} von ${job.entriesTotal} wird eingefügt`;
}

export default function Export() {
  usePageTitle('Alle Einträge als PDF');
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const [job, setJob] = useState(null);
  const [starting, setStarting] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const shownSince = useRef(0);
  const downloadedId = useRef(null);
  const resultHeading = useRef(null);

  useEffect(() => {
    loadExportInfo()
      .then(setInfo)
      .catch((err) => setError(err.message));
    const id = remembered();
    if (id) {
      loadExportStatus(id)
        .then((j) => {
          if (j.status === 'done') downloadedId.current = j.id; // already downloaded before
          shownSince.current = Date.now() - MIN_PROGRESS_MS;
          setJob(j);
        })
        .catch(() => remember(null));
    }
  }, []);

  // Poll while running; hold back "done" until the progress was visible for a moment.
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
          setJob(next); // cancelled or failed: show at once
          return;
        }
        // Finished: let the bar reach 100 % first
        setJob({ ...next, status: 'running', phase: 'finish', progress: 1 });
        const wait = Math.max(MIN_PROGRESS_MS - (Date.now() - shownSince.current), 350);
        timer = setTimeout(() => !stopped && setJob(next), wait);
      } catch (err) {
        if (!stopped) {
          setError(err.message);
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
    // Only (re)start when a new job begins running – not on every progress update
  }, [running, job?.id]);

  // Screen readers: announce steps of 25 %, not every update
  const quarter = running ? Math.floor((job.progress ?? 0) * 4) : -1;
  useEffect(() => {
    if (quarter > 0 && quarter < 4) setAnnouncement(`${quarter * 25} Prozent erstellt.`);
  }, [quarter]);

  // Finished → download once automatically, move focus to the result
  useEffect(() => {
    if (job?.status !== 'done') return;
    resultHeading.current?.focus();
    setAnnouncement(`Das PDF ist fertig: ${plural(job.pages, 'Seite', 'Seiten')}.`);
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
    setError('');
    setStarting(true);
    try {
      const j = await startExport();
      shownSince.current = Date.now();
      remember(j.id);
      setAnnouncement('Export gestartet.');
      setJob(j);
    } catch (err) {
      setError(err.message);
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

  const showProgress = job?.status === 'running';

  return (
    <section className="export-page">
      <Link to="/" className="back">
        <ArrowLeft aria-hidden="true" size={18} />
        Zur Startseite
      </Link>

      <header className="detail-head">
        <Box className="detail-title-block">
          <Typography variant="h1">Alle Einträge als PDF</Typography>
          <Typography className="detail-date">
            Erstellt ein einziges PDF mit allen Einträgen – zum Archivieren, Weitergeben oder Ausdrucken.
          </Typography>
        </Box>
      </header>

      <Typography className="sr-only" role="status" aria-live="polite">
        {announcement}
      </Typography>
      <Message>{error}</Message>

      {!info && !error && <Loading>Umfang wird berechnet …</Loading>}

      {info && (
        <Box className="export-stats" aria-label="Umfang des PDFs">
          <Stat
            Icon={FileStack}
            value={info.entries.toLocaleString('de-DE')}
            label={info.entries === 1 ? 'Eintrag' : 'Einträge'}
          />
          <Stat
            Icon={FileText}
            value={info.pages.toLocaleString('de-DE')}
            label="Seiten"
            note={`davon ${plural(info.tocPages, 'Seite', 'Seiten')} Inhaltsverzeichnis`}
          />
          <Stat
            Icon={HardDrive}
            value={`ca. ${formatSize(info.estimatedBytes)}`}
            label="Dateigröße"
            note="Fotos verkleinert, gut lesbar"
          />
        </Box>
      )}

      {info && info.entries === 0 && (
        <Typography className="hint">Es gibt noch keine Einträge, die exportiert werden könnten.</Typography>
      )}

      {info && info.entries > 0 && !job && (
        <Box className="panel export-panel">
          <Typography variant="h2">Das steckt im PDF</Typography>
          <List className="export-features">
            <ListItem>
              <ListOrdered aria-hidden="true" size={18} />
              <span>
                <strong>Inhaltsverzeichnis auf der ersten Seite</strong>, nach Kategorien geordnet, mit Seitenzahlen.
                Ein Klick auf einen Titel springt zum Eintrag.
              </span>
            </ListItem>
            <ListItem>
              <FileText aria-hidden="true" size={18} />
              <span>
                Jeder Eintrag beginnt auf einer neuen Seite: Beschreibung, Text, Links, Namen der Anhänge und alle
                Fotos.
              </span>
            </ListItem>
            <ListItem>
              <Bookmark aria-hidden="true" size={18} />
              <span>Lesezeichen je Kategorie und Eintrag für die Seitenleiste des PDF-Programms.</span>
            </ListItem>
          </List>
          <Typography className="hint export-note">
            Einträge im Papierkorb sind nicht enthalten. Angehängte PDFs werden nur mit ihrem Namen aufgeführt.
          </Typography>
          <ButtonRow className="form-actions">
            <Button
              variant="contained"
              startIcon={<Download aria-hidden="true" size={18} strokeWidth={2.5} />}
              onClick={begin}
              disabled={starting}
            >
              {starting ? 'Wird gestartet …' : 'PDF erstellen'}
            </Button>
          </ButtonRow>
        </Box>
      )}

      {showProgress && <ExportProgress job={job} onCancel={cancel} />}

      {job?.status === 'done' && (
        <Box className="panel export-panel export-result">
          <Box className="export-result-icon" aria-hidden="true">
            <CircleCheck size={30} />
          </Box>
          <Typography variant="h2" ref={resultHeading} tabIndex={-1}>
            Das PDF ist fertig
          </Typography>
          <Typography>
            {plural(job.entriesTotal, 'Eintrag', 'Einträge')} auf {plural(job.pages, 'Seite', 'Seiten')},{' '}
            {formatSize(job.bytes)}, erstellt in {durationText(job.elapsedMs)}. Der Download sollte bereits begonnen
            haben – sonst hier herunterladen:
          </Typography>
          <ButtonRow>
            <Button
              variant="contained"
              href={exportFileUrl(job.id)}
              download
              startIcon={<Download aria-hidden="true" size={18} strokeWidth={2.5} />}
            >
              PDF herunterladen
            </Button>
            <SecondaryButton startIcon={<RotateCcw aria-hidden="true" size={16} />} onClick={reset}>
              Neu erstellen
            </SecondaryButton>
          </ButtonRow>
          <Typography className="hint export-note">Die Datei liegt 30 Minuten zum Herunterladen bereit.</Typography>
        </Box>
      )}

      {(job?.status === 'cancelled' || job?.status === 'error') && (
        <Box className="panel export-panel">
          <Message kind={job.status === 'error' ? 'error' : 'success'}>
            {job.status === 'error' ? job.error : 'Der Export wurde abgebrochen.'}
          </Message>
          <ButtonRow>
            <Button variant="contained" startIcon={<RotateCcw aria-hidden="true" size={16} />} onClick={reset}>
              Zurück
            </Button>
          </ButtonRow>
        </Box>
      )}
    </section>
  );
}

function Stat({ Icon, value, label, note }) {
  return (
    <Stack direction="row" className="export-stat">
      <span className="export-stat-icon" aria-hidden="true">
        <Icon size={20} />
      </span>
      <span className="export-stat-text">
        <span className="export-stat-value">{value}</span>
        <span className="export-stat-label">
          {label}
          {note && <span className="export-stat-note"> · {note}</span>}
        </span>
      </span>
    </Stack>
  );
}

function ExportProgress({ job, onCancel }) {
  const percent = Math.round((job.progress ?? 0) * 100);
  const remaining = remainingText(job);
  return (
    <Box className="panel export-panel export-progress" aria-busy="true">
      <Box className="export-animation" aria-hidden="true">
        <span className="export-sheet sheet-1" />
        <span className="export-sheet sheet-2" />
        <span className="export-sheet sheet-3" />
        <span className="export-stack" />
      </Box>

      <Typography variant="h2">PDF wird erstellt …</Typography>
      <Typography className="export-step">{stepText(job)}</Typography>

      <LinearProgress
        variant="determinate"
        value={percent}
        aria-label="Fortschritt des Exports"
        aria-valuetext={`${percent} Prozent. ${remaining}.`}
        sx={EXPORT_BAR_SX}
      />

      <Stack direction="row" className="export-figures">
        <span className="export-percent">{percent} %</span>
        <span>{remaining}</span>
        <span className="export-elapsed">Bisher {durationText(job.elapsedMs)}</span>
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
