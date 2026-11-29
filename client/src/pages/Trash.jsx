import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArchiveRestore,
  ArrowLeft,
  Camera,
  Eye,
  FileText,
  Image,
  Paperclip,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import { purgeTrashEntry, loadTrash, emptyTrash, purgeTrashFile, restoreFromTrash, trashFileUrl } from '../api.js';
import { formatDate, formatSize, usePageTitle } from '../helpers.js';
import { CategoryLabel } from '../categoryStyle.jsx';
import Loading from '../components/Loading.jsx';
import Message from '../components/Message.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import TrashPreview from '../components/TrashPreview.jsx';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import ButtonRow from '../components/ButtonRow.jsx';
import SecondaryButton from '../components/SecondaryButton.jsx';
import DangerButton from '../components/DangerButton.jsx';

export default function Trash() {
  usePageTitle('Papierkorb');
  const [content, setContent] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [busy, setBusy] = useState(false);
  // Which confirmation is open: { kind: 'entry' | 'file' | 'empty', target }
  const [question, setQuestion] = useState(null);
  const [preview, setPreview] = useState(null);

  async function load() {
    try {
      setContent(await loadTrash());
    } catch (err) {
      setError(err.message);
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function perform(action, successMessage) {
    setBusy(true);
    setError('');
    setSuccess(null);
    try {
      await action();
      setSuccess(successMessage);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      setQuestion(null);
      await load();
    }
  }

  const restore = (e) =>
    perform(() => restoreFromTrash(e.id), {
      text: `„${e.title}“ wurde wiederhergestellt.`,
      link: `/entry/${e.id}`,
    });

  function confirmed() {
    if (question.kind === 'entry') {
      perform(() => purgeTrashEntry(question.target.id), {
        text: `„${question.target.title}“ wurde endgültig gelöscht.`,
      });
    } else if (question.kind === 'file') {
      const what = question.target.kind === 'photo' ? 'Das Foto' : 'Das PDF';
      perform(() => purgeTrashFile(question.target.file), { text: `${what} wurde endgültig gelöscht.` });
    } else {
      perform(() => emptyTrash(), { text: 'Der Papierkorb wurde geleert.' });
    }
  }

  const isEmpty = content && content.entries.length === 0 && content.orphanFiles.length === 0;

  return (
    <section>
      <Link to="/" className="back">
        <ArrowLeft aria-hidden="true" size={18} />
        Zur Startseite
      </Link>

      <header className="detail-head">
        <Box className="detail-title-block">
          <Typography variant="h1">Papierkorb</Typography>
          <Typography className="detail-date">
            Gelöschte Einträge bleiben hier, bis du sie wiederherstellst oder endgültig löschst.
          </Typography>
        </Box>
        {content && !isEmpty && (
          <DangerButton
            startIcon={<Trash2 aria-hidden="true" size={16} />}
            onClick={() => setQuestion({ kind: 'empty' })}
          >
            Papierkorb leeren
          </DangerButton>
        )}
      </header>

      {success && (
        <Message kind="success">
          {success.text}{' '}
          {success.link && (
            <Link to={success.link} className="message-link">
              Eintrag öffnen
            </Link>
          )}
        </Message>
      )}
      <Message>{error}</Message>

      {!content && !error && <Loading>Papierkorb wird geladen …</Loading>}

      {isEmpty && (
        <Box className="empty-state">
          <Trash2 className="empty-icon" aria-hidden="true" size={40} />
          <Typography className="empty-title">Der Papierkorb ist leer.</Typography>
        </Box>
      )}

      {content?.entries.length > 0 && (
        <>
          <Typography variant="h2" className="section-title">
            Gelöschte Einträge ({content.entries.length})
          </Typography>
          <List className="trash-list">
            {content.entries.map((e) => (
              <ListItem key={e.id} className="trash-item">
                <Box className="trash-info">
                  {e.category && <CategoryLabel name={e.category} />}
                  <button type="button" className="trash-title trash-title-button" onClick={() => setPreview(e)}>
                    {e.title}
                  </button>
                  <span className="trash-meta">
                    {e.deletedAt && <>Gelöscht {formatDate(e.deletedAt)}</>}
                    {e.photoCount > 0 && (
                      <span className="trash-symbol">
                        <Camera aria-hidden="true" size={14} /> {e.photoCount === 1 ? 'Foto' : `${e.photoCount} Fotos`}
                      </span>
                    )}
                    {e.attachmentCount > 0 && (
                      <span className="trash-symbol">
                        <Paperclip aria-hidden="true" size={14} /> {e.attachmentCount}{' '}
                        {e.attachmentCount === 1 ? 'PDF' : 'PDFs'}
                      </span>
                    )}
                  </span>
                </Box>
                <ButtonRow>
                  <SecondaryButton
                    size="small"
                    startIcon={<Eye aria-hidden="true" size={16} />}
                    onClick={() => setPreview(e)}
                    disabled={busy}
                  >
                    Ansehen<span className="sr-only"> {e.title}</span>
                  </SecondaryButton>
                  <SecondaryButton
                    size="small"
                    startIcon={<ArchiveRestore aria-hidden="true" size={16} />}
                    onClick={() => restore(e)}
                    disabled={busy}
                  >
                    Wiederherstellen<span className="sr-only"> {e.title}</span>
                  </SecondaryButton>
                  <DangerButton
                    size="small"
                    startIcon={<Trash2 aria-hidden="true" size={16} />}
                    onClick={() => setQuestion({ kind: 'entry', target: e })}
                    disabled={busy}
                  >
                    Endgültig löschen<span className="sr-only"> {e.title}</span>
                  </DangerButton>
                </ButtonRow>
              </ListItem>
            ))}
          </List>
        </>
      )}

      {content?.orphanFiles.length > 0 && (
        <>
          <Typography variant="h2" className="section-title">
            Entfernte Fotos und PDF-Anhänge ({content.orphanFiles.length})
          </Typography>
          <Typography className="hint trash-explanation">
            Diese Dateien wurden beim Bearbeiten aus einem Eintrag entfernt. Der Eintrag selbst existiert noch.
          </Typography>
          <List className="trash-list">
            {content.orphanFiles.map((p) => (
              <ListItem key={p.file} className="trash-item">
                <Box className="trash-info">
                  <a href={trashFileUrl(p.file)} target="_blank" rel="noreferrer" className="trash-title trash-file">
                    {p.kind === 'photo' ? (
                      <Image aria-hidden="true" size={16} />
                    ) : (
                      <FileText aria-hidden="true" size={16} />
                    )}{' '}
                    {p.file}
                  </a>
                  <span className="trash-meta">
                    {formatSize(p.size)} · entfernt {formatDate(p.deletedAt)}
                  </span>
                </Box>
                <DangerButton
                  size="small"
                  startIcon={<Trash2 aria-hidden="true" size={16} />}
                  onClick={() => setQuestion({ kind: 'file', target: p })}
                  disabled={busy}
                >
                  Endgültig löschen<span className="sr-only"> {p.file}</span>
                </DangerButton>
              </ListItem>
            ))}
          </List>
        </>
      )}

      <TrashPreview
        entry={preview}
        busy={busy}
        onClose={() => setPreview(null)}
        onRestore={(e) => {
          setPreview(null);
          restore(e);
        }}
        onDelete={(e) => {
          // Close the preview, then ask for confirmation as usual
          setPreview(null);
          setQuestion({ kind: 'entry', target: e });
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(question)}
        title={
          question?.kind === 'empty'
            ? 'Papierkorb leeren?'
            : question?.kind === 'file'
              ? `${question.target.kind === 'photo' ? 'Foto' : 'PDF'} endgültig löschen?`
              : `„${question?.target?.title ?? ''}“ endgültig löschen?`
        }
        Icon={TriangleAlert}
        confirmText={question?.kind === 'empty' ? 'Papierkorb endgültig leeren' : 'Endgültig löschen'}
        busy={busy}
        onConfirm={confirmed}
        onCancel={() => setQuestion(null)}
      >
        {question?.kind === 'empty' && content && (
          <Typography>
            Der Papierkorb enthält{' '}
            {[
              content.entries.length > 0 &&
                `${content.entries.length} ${content.entries.length === 1 ? 'Eintrag' : 'Einträge'}`,
              content.orphanFiles.length > 0 &&
                `${content.orphanFiles.length} ${content.orphanFiles.length === 1 ? 'einzelne Datei' : 'einzelne Dateien'}`,
            ]
              .filter(Boolean)
              .join(' und ')}
            . Alles wird samt Fotos und PDF-Anhängen von der Festplatte gelöscht.
          </Typography>
        )}
        {question?.kind === 'entry' && (
          <Typography>
            Der Eintrag wird mit allen Texten
            {question.target.photoCount === 1 && ', dem Foto'}
            {question.target.photoCount > 1 && `, ${question.target.photoCount} Fotos`}
            {question.target.attachmentCount === 1 && ' und dem PDF-Anhang'}
            {question.target.attachmentCount > 1 && ` und ${question.target.attachmentCount} PDF-Anhängen`} von der
            Festplatte gelöscht.
          </Typography>
        )}
        {question?.kind === 'file' && (
          <Typography>Die Datei „{question.target.file}“ wird von der Festplatte gelöscht.</Typography>
        )}
        <Typography className="warning-text">
          <strong>Das kann nicht rückgängig gemacht werden.</strong>
        </Typography>
      </ConfirmDialog>
    </section>
  );
}
