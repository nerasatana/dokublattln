import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCheck, FileDown, Flag, FlagOff, Pencil, Trash2 } from 'lucide-react';
import {
  isNotFoundError,
  loadEntry,
  deleteEntry,
  photoUrl,
  printPhotoUrl,
  clearReview,
  completeReview,
  flagForReview,
  saveTask,
} from '../api.js';
import { formatDate, pdfFileName, useFlashMessage, usePageTitle } from '../helpers.js';
import Loading from '../components/Loading.jsx';
import Message from '../components/Message.jsx';
import PhotoGallery from '../components/PhotoGallery.jsx';
import Highlighted, { searchTerms } from '../components/Highlighted.jsx';
import AttachmentList from '../components/AttachmentList.jsx';
import EntryLinks from '../components/EntryLinks.jsx';
import MarkdownText from '../components/MarkdownText.jsx';
import { setTask } from '../../../shared/markdown.js';
import NotFound from './NotFound.jsx';
import HitNavigator from '../components/HitNavigator.jsx';
import TextField from '@mui/material/TextField';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { PagerBar, PagerBottom, usePager } from '../components/Pager.jsx';
import { CategoryLabel } from '../categoryStyle.jsx';
import { sortAlphabetically } from '../../../shared/categories.js';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ButtonRow from '../components/ButtonRow.jsx';
import Button from '@mui/material/Button';
import SecondaryButton from '../components/SecondaryButton.jsx';
import DangerButton from '../components/DangerButton.jsx';

export default function Detail() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const searchText = searchParams.get('q') ?? '';
  const terms = useMemo(() => searchTerms(searchText), [searchText]);
  const message = useFlashMessage();
  const navigate = useNavigate();
  const location = useLocation();
  const pager = usePager(id, searchText);
  const returnTo = location.state?.pager?.returnTo;
  const homePage = location.state?.homePage;

  const [entry, setEntry] = useState(null);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [flagDialogOpen, setFlagDialogOpen] = useState(false);
  const [note, setNote] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [success, setSuccess] = useState('');
  const [missing, setMissing] = useState(false);
  const [taskError, setTaskError] = useState('');
  const taskSaves = useRef(Promise.resolve());
  const noteRef = useRef(null);
  const printInfoRef = useRef(null);
  const articleRef = useRef(null);

  // While printing, the page title equals the PDF file name (browsers suggest it);
  // printing always uses the light theme.
  useEffect(() => {
    if (!entry) return;
    let saved = null;
    function beforePrint() {
      saved = { title: document.title, currentTheme: document.documentElement.dataset.theme };
      const now = new Date();
      document.title = pdfFileName(entry.title, now);
      document.documentElement.dataset.theme = 'light';
      if (printInfoRef.current) {
        printInfoRef.current.textContent = `Exportiert am ${formatDate(now.toISOString())} aus Dokublattln`;
      }
    }
    function afterPrint() {
      if (!saved) return;
      document.title = saved.title;
      document.documentElement.dataset.theme = saved.currentTheme;
      saved = null;
    }
    window.addEventListener('beforeprint', beforePrint);
    window.addEventListener('afterprint', afterPrint);
    return () => {
      window.removeEventListener('beforeprint', beforePrint);
      window.removeEventListener('afterprint', afterPrint);
    };
  }, [entry]);
  usePageTitle(entry?.title ?? (missing ? 'Seite nicht gefunden' : undefined));

  // While paging, the previous entry stays visible until the next one has loaded – otherwise the page jumps.
  useEffect(() => {
    let cancelled = false;
    setError('');
    setSuccess('');
    setMissing(false);
    loadEntry(id)
      .then((e) => {
        if (cancelled) return;
        setEntry(e);
        window.scrollTo({ top: 0 });
      })
      .catch((err) => {
        if (cancelled) return;
        setEntry(null);
        if (isNotFoundError(err)) setMissing(true);
        else setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Shows the tick at once; saves run one after another so fast clicks don't overwrite each other.
  function toggleTask(index, checked) {
    const id = entry.id;
    const apply = (value) => (e) =>
      e?.id === id ? { ...e, ocrText: setTask(e.ocrText, index, value) ?? e.ocrText } : e;
    setTaskError('');
    setEntry(apply(checked));
    taskSaves.current = taskSaves.current
      .then(() => saveTask(id, index, checked))
      .then(
        (saved) => setEntry((e) => (e?.id === id ? { ...e, updated: saved.updated } : e)),
        (err) => {
          setEntry(apply(!checked));
          setTaskError(err.message);
        },
      );
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteEntry(id);
      navigate('/', { state: { message: `„${entry.title}“ wurde in den Papierkorb verschoben.` } });
    } catch (err) {
      setConfirmDelete(false);
      setError(err.message);
      setDeleting(false);
    }
  }

  function openFlagDialog() {
    setNote(entry.review?.note ?? '');
    setFlagDialogOpen(true);
  }

  async function handleFlag() {
    setReviewBusy(true);
    try {
      const updated = await flagForReview(id, note);
      setSuccess(entry.review ? 'Hinweis geändert.' : 'Eintrag ist jetzt zur Kontrolle markiert.');
      setEntry(updated);
      setFlagDialogOpen(false);
    } catch (err) {
      setError(err.message);
      setFlagDialogOpen(false);
    } finally {
      setReviewBusy(false);
    }
  }

  async function handleReviewDone(unflagOnly = false) {
    setReviewBusy(true);
    setError('');
    try {
      setEntry(await (unflagOnly ? clearReview(id) : completeReview(id)));
      setSuccess(unflagOnly ? 'Markierung aufgehoben.' : 'Kontrolle erledigt – die Markierung wurde entfernt.');
    } catch (err) {
      setError(err.message);
    } finally {
      setReviewBusy(false);
    }
  }

  const backLink = (
    <Link to={returnTo ?? (searchText ? `/?q=${encodeURIComponent(searchText)}` : (homePage ?? '/'))} className="back">
      <ArrowLeft aria-hidden="true" size={18} />
      {returnTo || searchText
        ? 'Zurück zu den Suchergebnissen'
        : homePage && homePage !== '/'
          ? `Zurück zur Liste (Seite ${new URLSearchParams(homePage.split('?')[1]).get('page') ?? 1})`
          : 'Zur Startseite'}
    </Link>
  );

  if (missing && !entry) return <NotFound />;
  if (error && !entry) {
    return (
      <section>
        {backLink}
        <Message>{error}</Message>
      </section>
    );
  }
  if (!entry) return <Loading>Eintrag wird geladen …</Loading>;
  const switching = entry.id !== id;
  const photoCount = entry.photos.length;

  return (
    <article ref={articleRef} className={switching ? 'switching' : undefined} aria-busy={switching}>
      <Stack direction="row" className="detail-bar">
        {backLink}
        <PagerBar info={pager} />
      </Stack>
      <Message kind="success">{success || message}</Message>
      <Message>{error}</Message>

      <header className="detail-head detail-head-entry">
        <Box className="detail-title-block">
          <Link to={`/?category=${encodeURIComponent(entry.category)}`} className="category-label-link">
            <CategoryLabel name={entry.category} />
          </Link>
          <Typography variant="h1">
            <Highlighted text={entry.title} terms={terms} anywhere />
          </Typography>
          <Typography className="detail-date">
            Erstellt {formatDate(entry.created)}
            {entry.updated !== entry.created && <> · geändert {formatDate(entry.updated)}</>}
            {entry.lastReviewed && <> · zuletzt kontrolliert {formatDate(entry.lastReviewed)}</>}
          </Typography>
          {entry.tags.length > 0 && (
            <List className="tags" aria-label="Tags">
              {sortAlphabetically(entry.tags).map((t) => (
                <ListItem key={t}>
                  <Link to={`/?tag=${encodeURIComponent(t)}`} title={`Alle Einträge mit dem Tag „${t}“`}>
                    <Highlighted text={t} terms={terms} />
                  </Link>
                </ListItem>
              ))}
            </List>
          )}
        </Box>
      </header>

      <Stack direction="row" className="detail-actions" role="group" aria-label="Aktionen zum Eintrag">
        <Button
          component={Link}
          to={`/entry/${id}/edit${location.search}`}
          state={location.state}
          variant="contained"
          startIcon={<Pencil aria-hidden="true" size={16} />}
        >
          Bearbeiten
        </Button>
        <SecondaryButton
          onClick={() => window.print()}
          title="Im Druckfenster „Als PDF speichern“ wählen"
          startIcon={<FileDown aria-hidden="true" size={16} />}
        >
          Als PDF speichern
        </SecondaryButton>
        {!entry.review && (
          <SecondaryButton onClick={openFlagDialog} startIcon={<Flag aria-hidden="true" size={16} />}>
            Zur Kontrolle markieren
          </SecondaryButton>
        )}
        <DangerButton
          className="detail-actions-end"
          onClick={() => setConfirmDelete(true)}
          startIcon={<Trash2 aria-hidden="true" size={16} />}
        >
          Löschen
        </DangerButton>
      </Stack>

      {entry.review && (
        <section className="review-notice" aria-labelledby="review-title">
          <Box className="review-content">
            <Typography variant="h2" id="review-title" className="review-title">
              <Flag aria-hidden="true" size={18} />
              Zur Kontrolle markiert
              {entry.review.flaggedAt && <span className="review-date">seit {formatDate(entry.review.flaggedAt)}</span>}
            </Typography>
            <Typography className="review-text">
              {entry.review.note || 'Bitte prüfen, ob die Angaben in diesem Eintrag noch stimmen.'}
            </Typography>
          </Box>
          <ButtonRow>
            <Button
              variant="contained"
              size="small"
              startIcon={<CheckCheck aria-hidden="true" size={16} />}
              onClick={() => handleReviewDone()}
              disabled={reviewBusy}
            >
              {reviewBusy ? 'Wird gespeichert …' : 'Kontrolle erledigt'}
            </Button>
            <SecondaryButton
              size="small"
              startIcon={<Pencil aria-hidden="true" size={14} />}
              onClick={openFlagDialog}
              disabled={reviewBusy}
            >
              Hinweis ändern
            </SecondaryButton>
            <SecondaryButton
              size="small"
              startIcon={<FlagOff aria-hidden="true" size={14} />}
              onClick={() => handleReviewDone(true)}
              disabled={reviewBusy}
              title="Markierung entfernen, ohne den Eintrag als kontrolliert zu vermerken"
            >
              Markierung aufheben
            </SecondaryButton>
          </ButtonRow>
        </section>
      )}

      <Box className={photoCount ? 'split-layout detail-split' : 'split-layout detail-split no-photo'}>
        {photoCount > 0 && (
          <figure className="photo-column">
            <PhotoGallery
              key={entry.id}
              photos={entry.photos.map((file, i) => ({
                src: photoUrl(file),
                printSrc: printPhotoUrl(file),
                alt:
                  photoCount > 1 ? `Foto ${i + 1} von ${photoCount} zu „${entry.title}“` : `Foto zu „${entry.title}“`,
              }))}
            />
          </figure>
        )}

        <Box className="form-column">
          {entry.attachments.length > 0 && (
            <section className="panel" aria-labelledby="title-attachments">
              <Typography variant="h2" id="title-attachments">
                PDF-Anhänge
              </Typography>
              <AttachmentList attachments={entry.attachments} terms={terms} />
            </section>
          )}

          <section className="panel" aria-labelledby="title-description">
            <Typography variant="h2" id="title-description">
              Beschreibung
            </Typography>
            <Typography className="body-text">
              {entry.description ? <Highlighted text={entry.description} terms={terms} /> : '–'}
            </Typography>
          </section>

          <section className="panel" aria-labelledby="title-text">
            <Typography variant="h2" id="title-text">
              {photoCount > 1 ? 'Text von den Fotos' : photoCount ? 'Text vom Foto' : 'Weitere Inhalte'}
            </Typography>
            <MarkdownText text={entry.ocrText} terms={terms} onToggleTask={toggleTask} />
            <Message>{taskError}</Message>
          </section>

          <EntryLinks
            entry={entry}
            terms={terms}
            onSaved={setEntry}
            onMessage={(text) => {
              setError('');
              setSuccess(text);
            }}
          />
        </Box>
      </Box>

      <Typography ref={printInfoRef} className="print-only print-info" />

      <PagerBottom info={pager} />

      {terms.length > 0 && <HitNavigator key={searchText} containerRef={articleRef} searchText={searchText} />}

      <ConfirmDialog
        isOpen={flagDialogOpen}
        title={entry.review ? 'Hinweis zur Kontrolle ändern' : 'Zur Kontrolle markieren'}
        Icon={Flag}
        confirmText={entry.review ? 'Hinweis speichern' : 'Markieren'}
        tone="primary"
        initialFocus={noteRef}
        busy={reviewBusy}
        onConfirm={handleFlag}
        onCancel={() => setFlagDialogOpen(false)}
      >
        <Typography>
          Der Eintrag wird für alle sichtbar als <strong>„Zu kontrollieren“</strong> gekennzeichnet und lässt sich auf
          der Startseite herausfiltern. Wer ihn geprüft hat, klickt auf „Kontrolle erledigt“.
        </Typography>
        <TextField
          id="review-notice"
          label="Was soll geprüft werden? (optional)"
          inputRef={noteRef}
          multiline
          minRows={3}
          fullWidth
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="z. B. Telefonnummer noch aktuell?"
          slotProps={{ htmlInput: { maxLength: 500 } }}
          sx={{ mt: 1 }}
        />
      </ConfirmDialog>

      <ConfirmDialog
        isOpen={confirmDelete}
        title={`„${entry.title}“ löschen?`}
        Icon={Trash2}
        confirmText="In den Papierkorb verschieben"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      >
        <Typography>Folgendes wird in den Papierkorb verschoben:</Typography>
        <List className="confirm-list">
          <ListItem>der Eintrag mit Titel, Tags, Beschreibung und Text</ListItem>
          {photoCount > 0 && <ListItem>{photoCount === 1 ? 'das Foto' : `die ${photoCount} Fotos`}</ListItem>}
          {entry.attachments.length > 0 && (
            <ListItem>
              {entry.attachments.length === 1 ? 'der PDF-Anhang' : `die ${entry.attachments.length} PDF-Anhänge`}:{' '}
              {entry.attachments.map((a) => a.name).join(', ')}
            </ListItem>
          )}
        </List>
        <Typography>
          Der Eintrag ist danach nicht mehr in der Suche zu finden. Die Dateien werden aber{' '}
          <strong>nicht endgültig gelöscht</strong>: Sie liegen im Ordner <code>data/trash</code> und lassen sich bei
          Bedarf wiederherstellen.
        </Typography>
      </ConfirmDialog>
    </article>
  );
}
