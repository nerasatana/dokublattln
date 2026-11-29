import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Camera, ImagePlus, ScanText, X } from 'lucide-react';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import { analyze, saveEntry, uploadPhotoOnly } from '../api.js';
import { prepareImageForOcr } from '../prepareImage.js';
import { imageFileError, usePageTitle } from '../helpers.js';
import { MAX_PHOTOS, MAX_PHOTO_BYTES } from '../../../shared/limits.js';
import Loading from '../components/Loading.jsx';
import Message from '../components/Message.jsx';
import EntryForm from '../components/EntryForm.jsx';
import DropZone from '../components/DropZone.jsx';
import PhotosField, { photosForServer, uploadedPhotosForForm } from '../components/PhotosField.jsx';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ButtonRow from '../components/ButtonRow.jsx';
import Button from '@mui/material/Button';
import IconAction from '../components/IconAction.jsx';

// The three paths from the choice page; the path is in the URL: /new/<mode>
const MODES = {
  photo: {
    title: 'Fotos hochladen',
    subtitle:
      'Die Fotos werden gespeichert, ohne dass Text ausgelesen wird. Titel und Stichworte trägst du danach selbst ein.',
  },
  'no-photo': {
    title: 'Neuer Eintrag ohne Foto',
  },
  ocr: {
    title: 'Text aus Foto erkennen',
    subtitle:
      'Fotografiere einen Aushang, ein Typenschild oder eine Anleitung – der Text wird automatisch erkannt. Bei mehreren Seiten (z. B. Vorder- und Rückseite) einfach mehrere Fotos wählen.',
  },
};

let nextKey = 1;

// With photos: pick → upload one by one (with/without OCR) → review view → save. Without photo: just the form.
export default function NewEntry() {
  const { mode } = useParams();
  const modeConfig = MODES[mode];
  usePageTitle(modeConfig?.title ?? 'Neuer Eintrag');
  const navigate = useNavigate();

  const [picked, setPicked] = useState([]); // [{ key, file, src }]
  const [rejected, setRejected] = useState([]);
  const [progress, setProgress] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [photos, setPhotos] = useState([]);
  const objectUrls = useRef([]);

  // Release the preview URLs when leaving the page
  useEffect(() => () => objectUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  if (!modeConfig) return <Navigate to="/new" replace />;

  const withOcr = mode === 'ocr';
  const uploading = Boolean(progress);
  const photosUploading = photos.some((p) => p.status === 'loading');

  function handleFilesSelected(event) {
    const fileList = [...(event.target.files ?? [])];
    event.target.value = ''; // allow picking the same file again
    setError('');
    let remaining = MAX_PHOTOS - picked.length;
    const accepted = [];
    const problems = [];
    for (const file of fileList) {
      const problem = imageFileError(file) || (remaining <= 0 && `Höchstens ${MAX_PHOTOS} Fotos pro Eintrag.`);
      if (problem) {
        problems.push(`${file.name}: ${problem}`);
        continue;
      }
      remaining--;
      const src = URL.createObjectURL(file);
      objectUrls.current.push(src);
      accepted.push({ key: nextKey++, file, src });
    }
    setRejected(problems);
    setPicked((prev) => [...prev, ...accepted]);
  }

  async function upload(event) {
    event.preventDefault();
    if (picked.length === 0) return setError('Bitte zuerst ein Foto auswählen.');
    setError('');
    const responses = [];
    const start = Date.now();
    try {
      for (const [i, p] of picked.entries()) {
        const of = picked.length > 1 ? ` (Foto ${i + 1} von ${picked.length})` : '';
        if (withOcr) {
          setProgress(`Text wird erkannt${of} … das kann einige Sekunden dauern.`);
          const ocrImage = await prepareImageForOcr(p.file);
          responses.push({ ...(await analyze(p.file, ocrImage)), src: p.src });
        } else {
          setProgress(`Foto wird hochgeladen${of} …`);
          responses.push({ ...(await uploadPhotoOnly(p.file)), src: p.src });
        }
      }
    } catch (err) {
      setError(err.message);
      setProgress('');
      return;
    }
    const readable = responses.filter((r) => r.readable);
    const joinTexts = (list) => list.filter(Boolean).join('\n\n');
    setResult({
      noOcr: !withOcr,
      total: responses.length,
      readableCount: readable.length,
      text: joinTexts(readable.map((r) => r.text)),
      rawText: joinTexts(responses.filter((r) => !r.readable).map((r) => r.rawText)),
      suggestedTitle: readable.find((r) => r.suggestedTitle)?.suggestedTitle ?? '',
      seconds: ((Date.now() - start) / 1000).toFixed(1),
    });
    setPhotos(uploadedPhotosForForm(responses));
    setProgress('');
  }

  async function save(values) {
    setError('');
    setSaving(true);
    try {
      const entry = await saveEntry({ ...values, photos: photosForServer(photos) });
      navigate(`/entry/${entry.id}`, { state: { message: 'Eintrag gespeichert.' } });
      return true;
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  const otherOption = (
    <Link to="/new" className="back">
      <ArrowLeft aria-hidden="true" size={18} />
      Andere Option wählen
    </Link>
  );

  // ---- Without photo ----
  if (mode === 'no-photo') {
    return (
      <section className="no-photo">
        {otherOption}
        <Typography variant="h1">{modeConfig.title}</Typography>
        <Message>{error}</Message>
        <EntryForm
          onSave={save}
          onCancel={() => navigate('/')}
          saving={saving}
          buttonText="Eintrag speichern"
          checkSimilar
          draftKey="new"
          ocrLabel="Weitere Inhalte"
          ocrHelp="Z. B. längere Anleitungen oder abgeschriebene Listen – alles, was über die Beschreibung hinausgeht."
        />
      </section>
    );
  }

  // ---- Review view: photos + form ----
  if (result) {
    const anyReadable = result.readableCount > 0;
    const several = result.total > 1;
    return (
      <section>
        {otherOption}
        <Typography variant="h1">Eintrag prüfen</Typography>
        <Message>{error}</Message>

        <Box className="split-layout">
          <Box className="photo-column">
            <PhotosField photos={photos} setPhotos={setPhotos} locked={saving} />
          </Box>

          <Box className="form-column">
            {result.noOcr ? (
              <Alert severity="info" role="status" icon={<ImagePlus size={18} />} sx={{ mb: '1rem' }}>
                {several ? `${result.total} Fotos übernommen.` : 'Foto übernommen.'} Titel und Stichworte bitte selbst
                eintragen.
              </Alert>
            ) : anyReadable ? (
              <Alert severity="info" role="status" icon={<ScanText size={18} />} sx={{ mb: '1rem' }}>
                {result.readableCount < result.total
                  ? `Text auf ${result.readableCount} von ${result.total} Fotos erkannt (${result.seconds} s). Bitte prüfen und die Inhalte der übrigen Fotos selbst ergänzen.`
                  : `Text erkannt in ${result.seconds} s. Bitte prüfen und bei Bedarf korrigieren.`}
              </Alert>
            ) : (
              <HandwritingNotice rawText={result.rawText} several={several} />
            )}

            <EntryForm
              initialValues={{ title: result.suggestedTitle, ocrText: result.text }}
              onSave={save}
              onCancel={() => navigate('/')}
              saving={saving}
              waitingFor={photosUploading ? 'Foto wird noch hochgeladen …' : ''}
              changedOutside // the photos are uploaded, but the entry is not saved yet
              buttonText="Eintrag speichern"
              checkSimilar
              ocrLabel={anyReadable ? 'Erkannter Text' : several ? 'Text von den Fotos' : 'Text vom Foto'}
              ocrHelp={
                anyReadable
                  ? 'Automatisch ausgelesen – bitte kurz prüfen und Fehler korrigieren.'
                  : 'Was auf den Fotos steht. Abgeschriebener Text macht den Eintrag über die Suche auffindbar.'
              }
              ocrPlaceholder={anyReadable ? '' : 'Inhalte und Stichworte von den Fotos abschreiben …'}
            />
          </Box>
        </Box>
      </section>
    );
  }

  // ---- Pick and upload photos ----
  return (
    <section>
      {otherOption}
      <Typography variant="h1">{modeConfig.title}</Typography>
      <Typography className="subtitle">{modeConfig.subtitle}</Typography>

      <form onSubmit={upload} className="upload-form">
        <DropZone
          id="photo"
          Icon={Camera}
          title={
            picked.length === 0
              ? 'Fotos auswählen oder hierher ziehen'
              : picked.length === 1
                ? '1 Foto ausgewählt'
                : `${picked.length} Fotos ausgewählt`
          }
          note={
            picked.length
              ? 'Klicken oder ziehen, um weitere Fotos hinzuzufügen'
              : `Ein oder mehrere Fotos · JPG, PNG oder WebP, je max. ${MAX_PHOTO_BYTES / 1024 / 1024} MB`
          }
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={handleFilesSelected}
          disabled={uploading || picked.length >= MAX_PHOTOS}
        />

        {picked.length > 0 && (
          <List className="photo-grid" aria-label="Ausgewählte Fotos">
            {picked.map((p, i) => (
              <ListItem key={p.key} className="photo-tile">
                <span className="photo-tile-image">
                  <img src={p.src} alt={`Foto ${i + 1}: ${p.file.name}`} />
                  {i === 0 && <span className="photo-tile-badge">Titelbild</span>}
                </span>
                <Stack direction="row" className="photo-tile-actions">
                  <span className="photo-tile-name">{p.file.name}</span>
                  <IconAction
                    tone="danger"
                    label={`„${p.file.name}“ entfernen`}
                    title="Entfernen"
                    onClick={() => setPicked((prev) => prev.filter((x) => x.key !== p.key))}
                    disabled={uploading}
                  >
                    <X aria-hidden="true" size={16} />
                  </IconAction>
                </Stack>
              </ListItem>
            ))}
          </List>
        )}

        {rejected.length > 0 && (
          <Message>
            {rejected.length === 1 ? 'Nicht übernommen: ' : 'Diese Dateien wurden nicht übernommen: '}
            {rejected.join(' · ')}
          </Message>
        )}
        <Message>{error}</Message>
        {uploading && <Loading>{progress}</Loading>}

        <ButtonRow>
          <Button
            type="submit"
            variant="contained"
            startIcon={withOcr ? <ScanText aria-hidden="true" size={18} /> : <ImagePlus aria-hidden="true" size={18} />}
            disabled={picked.length === 0 || uploading}
          >
            {withOcr ? 'Text erkennen' : picked.length > 1 ? 'Fotos übernehmen' : 'Foto übernehmen'}
          </Button>
        </ButtonRow>
      </form>
    </section>
  );
}

function HandwritingNotice({ rawText, several }) {
  return (
    <Alert severity="warning" role="status" sx={{ mb: '1rem', fontWeight: 'normal' }}>
      <AlertTitle>
        {several ? 'Der Text auf diesen Fotos' : 'Der Text auf diesem Foto'} konnte nicht erkannt werden.
      </AlertTitle>
      <Typography sx={{ m: 0 }}>
        Handgeschriebener Text wird nicht erkannt – auch unscharfe oder schräge Fotos können die Ursache sein. Bitte
        trag Titel, Stichworte und die wichtigsten Inhalte selbst ein, damit der Eintrag über die Suche gefunden wird.
      </Typography>
      {rawText && (
        <Box
          component="details"
          sx={{ mt: '0.5rem', '& summary': { cursor: 'pointer', fontWeight: 600, color: 'var(--primary-text)' } }}
        >
          <summary>Unsicheres Ergebnis trotzdem ansehen</summary>
          <pre className="raw-text">{rawText}</pre>
        </Box>
      )}
    </Alert>
  );
}
