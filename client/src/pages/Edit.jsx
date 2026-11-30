import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { isNotFoundError, updateEntry, loadEntry } from '../api.js';
import { usePageTitle } from '../helpers.js';
import Loading from '../components/Loading.jsx';
import Message from '../components/Message.jsx';
import NotFound from './NotFound.jsx';
import EntryForm from '../components/EntryForm.jsx';
import { attachmentsForForm } from '../components/AttachmentsField.jsx';
import PhotosField, { photosForForm, photosForServer } from '../components/PhotosField.jsx';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

export default function Edit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state: origin, search } = useLocation();
  const returnTo = `/entry/${id}${search}`; // keep ?q=… (highlighting, paging)
  const [entry, setEntry] = useState(null);
  const [missing, setMissing] = useState(false);
  usePageTitle(entry ? `Bearbeiten: ${entry.title}` : missing ? 'Seite nicht gefunden' : 'Eintrag bearbeiten');
  const [photos, setPhotos] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(false);

  const load = useCallback(
    (isCancelled = () => false) => {
      setMissing(false);
      setError('');
      setConflict(false);
      return loadEntry(id)
        .then((e) => {
          if (isCancelled()) return;
          setEntry(e);
          setPhotos(photosForForm(e.photos));
        })
        .catch((err) => {
          if (isCancelled()) return;
          if (isNotFoundError(err)) setMissing(true);
          else setError(err.message);
        });
    },
    [id],
  );

  useEffect(() => {
    let cancelled = false;
    load(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [load]);

  async function save(values) {
    setError('');
    setSaving(true);
    try {
      await updateEntry(id, { ...values, photos: photosForServer(photos), version: entry.version });
      navigate(returnTo, { state: { ...origin, message: 'Änderungen gespeichert.' } });
      return true;
    } catch (err) {
      setError(err.message);
      setConflict(err.status === 409);
      setSaving(false);
    }
  }

  if (missing && !entry) return <NotFound />;
  if (error && !entry) {
    return (
      <section>
        <Message>{error}</Message>
        <Link to="/">Zur Startseite</Link>
      </section>
    );
  }
  if (!entry) return <Loading>Eintrag wird geladen …</Loading>;

  const hasPhotos = entry.photos.length > 0;
  const photosChanged =
    photos.some((p) => p.status === 'loading') ||
    JSON.stringify(photosForServer(photos)) !== JSON.stringify(entry.photos.map((file) => ({ file })));

  return (
    <section>
      <Link to={returnTo} state={origin} className="back">
        <ArrowLeft aria-hidden="true" size={18} />
        Zurück zum Eintrag
      </Link>
      <Typography variant="h1">Eintrag bearbeiten</Typography>
      <Message>{conflict ? <ConflictMessage error={error} id={id} onReload={() => load()} /> : error}</Message>

      <Box className="split-layout">
        <Box className="photo-column">
          <PhotosField photos={photos} setPhotos={setPhotos} locked={saving} title={entry.title} />
        </Box>
        <Box className="form-column">
          <EntryForm
            key={entry.version}
            initialValues={{
              ...entry,
              tags: entry.tags.join(', '),
              attachments: attachmentsForForm(entry.attachments),
            }}
            onSave={save}
            onCancel={() => navigate(returnTo, { state: origin })}
            changedOutside={photosChanged}
            saving={saving}
            waitingFor={photos.some((p) => p.status === 'loading') ? 'Foto wird noch hochgeladen …' : ''}
            buttonText="Änderungen speichern"
            ocrLabel={hasPhotos ? 'Text von den Fotos' : 'Weitere Inhalte'}
            ocrHelp={
              hasPhotos
                ? 'Was auf den Fotos steht. Abgeschriebener Text macht den Eintrag über die Suche auffindbar.'
                : 'Z. B. längere Anleitungen oder abgeschriebene Listen – alles, was über die Beschreibung hinausgeht.'
            }
          />
        </Box>
      </Box>
    </section>
  );
}

function ConflictMessage({ error, id, onReload }) {
  return (
    <>
      {error} „Aktuelle Version laden“ ersetzt den Inhalt des Formulars – kopiere wichtige Texte vorher.
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
        <Button variant="outlined" color="inherit" size="small" onClick={onReload}>
          Aktuelle Version laden
        </Button>
        <Button color="inherit" size="small" href={`/entry/${encodeURIComponent(id)}`} target="_blank" rel="noopener">
          In neuem Tab ansehen
        </Button>
      </Box>
    </>
  );
}
