import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { updateEntry, loadEntry } from '../api.js';
import { usePageTitle } from '../helpers.js';
import Loading from '../components/Loading.jsx';
import Message from '../components/Message.jsx';
import MissingEntry, { isMissingEntryError } from '../components/MissingEntry.jsx';
import EntryForm from '../components/EntryForm.jsx';
import { attachmentsForForm } from '../components/AttachmentsField.jsx';
import PhotosField, { photosForForm, photosForServer } from '../components/PhotosField.jsx';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export default function Edit() {
  const { id } = useParams();
  const navigate = useNavigate();
  // Pass the detail page's state (pager list) back when returning
  const { state: origin, search } = useLocation();
  const returnTo = `/entry/${id}${search}`; // keep ?q=… (highlighting, paging)
  const [entry, setEntry] = useState(null);
  const [missing, setMissing] = useState(false);
  const [reloadCount, setReloadCount] = useState(0); // +1 after restoring from the trash → load again
  usePageTitle(entry ? `Bearbeiten: ${entry.title}` : missing ? 'Eintrag nicht gefunden' : 'Eintrag bearbeiten');
  const [photos, setPhotos] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setMissing(false);
    setError('');
    loadEntry(id)
      .then((e) => {
        if (cancelled) return;
        setEntry(e);
        setPhotos(photosForForm(e.photos));
      })
      .catch((err) => {
        if (cancelled) return;
        if (isMissingEntryError(err)) setMissing(true);
        else setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadCount]);

  async function save(values) {
    setError('');
    setSaving(true);
    try {
      await updateEntry(id, { ...values, photos: photosForServer(photos) });
      navigate(returnTo, { state: { ...origin, message: 'Änderungen gespeichert.' } });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  if (missing && !entry) return <MissingEntry id={id} onRestored={() => setReloadCount((n) => n + 1)} />;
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

  return (
    <section>
      <Link to={returnTo} state={origin} className="back">
        <ArrowLeft aria-hidden="true" size={18} />
        Zurück zum Eintrag
      </Link>
      <Typography variant="h1">Eintrag bearbeiten</Typography>
      <Message>{error}</Message>

      <Box className="split-layout">
        <Box className="photo-column">
          <PhotosField photos={photos} setPhotos={setPhotos} locked={saving} title={entry.title} />
        </Box>
        <Box className="form-column">
          <EntryForm
            initialValues={{ ...entry, tags: entry.tags.join(', '), attachments: attachmentsForForm(entry.attachments) }}
            onSave={save}
            onCancel={() => navigate(returnTo, { state: origin })}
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
