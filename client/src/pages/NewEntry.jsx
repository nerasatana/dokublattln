import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Camera, ImagePlus, ScanText } from 'lucide-react';
import { analyze, saveEntry, uploadPhotoOnly } from '../api.js';
import { prepareImageForOcr } from '../prepareImage.js';
import { imageFileError, usePageTitle } from '../helpers.js';
import { MAX_PHOTOS, MAX_PHOTO_BYTES } from '../../../shared/limits.js';
import Loading from '../components/Loading.jsx';
import Message from '../components/Message.jsx';
import EntryForm from '../components/EntryForm.jsx';
import DropZone from '../components/DropZone.jsx';
import OcrResultNotice from '../components/OcrResultNotice.jsx';
import PickedPhotos from '../components/PickedPhotos.jsx';
import PhotosField, { photosForServer, uploadedPhotosForForm } from '../components/PhotosField.jsx';
import { useLeaveGuard } from '../components/useLeaveGuard.jsx';
import { newKey, pickFiles, usePreviewUrls } from '../components/useUploadList.js';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import ButtonRow from '../components/ButtonRow.jsx';
import Button from '@mui/material/Button';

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

// Only mounted while photos are picked: the entry form brings its own guard, and the router allows one
function PickedPhotosGuard({ count }) {
  const { dialog } = useLeaveGuard(
    count > 0,
    count === 1
      ? 'Das ausgewählte Foto ist noch nicht übernommen.'
      : 'Die ausgewählten Fotos sind noch nicht übernommen.',
  );
  return dialog;
}

export default function NewEntry() {
  const { mode } = useParams();
  const modeConfig = MODES[mode];
  usePageTitle(modeConfig?.title ?? 'Neuer Eintrag');
  const navigate = useNavigate();

  const [picked, setPicked] = useState([]);
  const [rejected, setRejected] = useState([]);
  const [progress, setProgress] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [photos, setPhotos] = useState([]);
  const previewUrl = usePreviewUrls();

  if (!modeConfig) return <Navigate to="/new" replace />;

  const withOcr = mode === 'ocr';
  const uploading = Boolean(progress);
  const photosUploading = photos.some((p) => p.status === 'loading');

  function handleFilesSelected(event) {
    const fileList = [...(event.target.files ?? [])];
    event.target.value = '';
    setError('');
    const checked = pickFiles(fileList, {
      room: MAX_PHOTOS - picked.length,
      check: imageFileError,
      tooMany: `Höchstens ${MAX_PHOTOS} Fotos pro Eintrag.`,
    });
    setRejected(checked.filter((c) => c.error).map((c) => `${c.file.name}: ${c.error}`));
    const accepted = checked
      .filter((c) => !c.error)
      .map(({ file }) => ({ key: newKey(), file, src: previewUrl(file) }));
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
          ocrLabel="Weitere Inhalte"
          ocrHelp="Z. B. längere Anleitungen oder abgeschriebene Listen – alles, was über die Beschreibung hinausgeht."
        />
      </section>
    );
  }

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
            <OcrResultNotice result={result} />

            <EntryForm
              initialValues={{ title: result.suggestedTitle, ocrText: result.text }}
              onSave={save}
              onCancel={() => navigate('/')}
              saving={saving}
              waitingFor={photosUploading ? 'Foto wird noch hochgeladen …' : ''}
              changedOutside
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

  return (
    <section>
      {otherOption}
      <Typography variant="h1">{modeConfig.title}</Typography>
      <Typography className="subtitle">{modeConfig.subtitle}</Typography>

      <PickedPhotosGuard count={picked.length} />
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

        <PickedPhotos
          picked={picked}
          onRemove={(key) => setPicked((prev) => prev.filter((x) => x.key !== key))}
          disabled={uploading}
        />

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
