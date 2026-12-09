import { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { exportFileUrl, loadExportInfo } from '../api.js';
import { formatSize, usePageTitle } from '../helpers.js';
import Loading from '../components/Loading.jsx';
import Message from '../components/Message.jsx';
import ExportProgress, { ExportStat } from '../components/ExportProgress.jsx';
import { durationText, plural } from '../components/exportTexts.js';
import { useExportJob } from '../components/useExportJob.js';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import ButtonRow from '../components/ButtonRow.jsx';
import Button from '@mui/material/Button';
import SecondaryButton from '../components/SecondaryButton.jsx';

export default function Export() {
  usePageTitle('Alle Einträge als PDF');
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const { job, starting, announcement, resultHeading, begin, cancel, reset } = useExportJob(setError);

  useEffect(() => {
    loadExportInfo()
      .then(setInfo)
      .catch((err) => setError(err.message));
  }, []);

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
          <ExportStat
            Icon={FileStack}
            value={info.entries.toLocaleString('de-DE')}
            label={info.entries === 1 ? 'Eintrag' : 'Einträge'}
          />
          <ExportStat
            Icon={FileText}
            value={info.pages.toLocaleString('de-DE')}
            label="Seiten"
            note={`davon ${plural(info.tocPages, 'Seite', 'Seiten')} Inhaltsverzeichnis`}
          />
          <ExportStat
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
              <Box component="span">
                <strong>Inhaltsverzeichnis auf der ersten Seite</strong>, nach Kategorien geordnet, mit Seitenzahlen.
                Ein Klick auf einen Titel springt zum Eintrag.
              </Box>
            </ListItem>
            <ListItem>
              <FileText aria-hidden="true" size={18} />
              <Box component="span">
                Jeder Eintrag beginnt auf einer neuen Seite: Beschreibung, Text, Links, Namen der Anhänge und alle
                Fotos.
              </Box>
            </ListItem>
            <ListItem>
              <Bookmark aria-hidden="true" size={18} />
              <Box component="span">Lesezeichen je Kategorie und Eintrag für die Seitenleiste des PDF-Programms.</Box>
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
