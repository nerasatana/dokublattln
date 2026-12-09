import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Camera, ImagePlus, ScanText } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { analyze, saveEntry, uploadPhotoOnly } from '../api.js';
import { prepareImageForOcr } from '../prepareImage.js';
import { imageFileError, usePageTitle } from '../helpers.js';
import { MAX_PHOTOS, MAX_PHOTO_BYTES } from '#shared/limits.js';
import Loading from '../components/Loading.jsx';
import Message from '../components/Message.jsx';
import EntryForm from '../components/EntryForm.jsx';
import DropZone from '../components/DropZone.jsx';
import OcrResultNotice from '../components/OcrResultNotice.jsx';
import PickedPhotos from '../components/PickedPhotos.jsx';
import PhotosField, { photosForServer, uploadedPhotosForForm } from '../components/PhotosField.jsx';
import { useLeaveGuard } from '../components/useLeaveGuard.jsx';
import { newKey, pickFiles, usePreviewUrls } from '../components/useUploadList.js';
import ButtonRow from '../components/ButtonRow.jsx';

// URL mode → message keys newEntry.<key>.title / .subtitle
const MODES = { photo: 'photo', 'no-photo': 'noPhoto', ocr: 'ocr' };

// Only mounted while photos are picked: the entry form brings its own guard, and the router allows one
function PickedPhotosGuard({ count }) {
  const { t } = useTranslation();
  const { dialog } = useLeaveGuard(count > 0, t('newEntry.pickedNotTaken', { count }));
  return dialog;
}

export default function NewEntry() {
  const { t } = useTranslation();
  const { mode } = useParams();
  const modeKey = MODES[mode];
  const modeTitle = modeKey ? t(`newEntry.${modeKey}.title`) : '';
  usePageTitle(modeTitle || t('nav.newEntry'));
  const navigate = useNavigate();

  const [picked, setPicked] = useState([]);
  const [rejected, setRejected] = useState([]);
  const [progress, setProgress] = useState(null); // { n, count } of the photo being processed
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [photos, setPhotos] = useState([]);
  const previewUrl = usePreviewUrls();

  if (!modeKey) return <Navigate to="/new" replace />;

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
      tooMany: t('photos.tooMany', { max: MAX_PHOTOS }),
    });
    setRejected(checked.filter((c) => c.error).map((c) => `${c.file.name}: ${c.error}`));
    const accepted = checked
      .filter((c) => !c.error)
      .map(({ file }) => ({ key: newKey(), file, src: previewUrl(file) }));
    setPicked((prev) => [...prev, ...accepted]);
  }

  async function upload(event) {
    event.preventDefault();
    if (picked.length === 0) return setError(t('newEntry.pickFirst'));
    setError('');
    const responses = [];
    const start = Date.now();
    try {
      for (const [i, p] of picked.entries()) {
        setProgress({ n: i + 1, count: picked.length });
        if (withOcr) {
          const ocrImage = await prepareImageForOcr(p.file);
          responses.push({ ...(await analyze(p.file, ocrImage)), src: p.src });
        } else {
          responses.push({ ...(await uploadPhotoOnly(p.file)), src: p.src });
        }
      }
    } catch (err) {
      setError(err.message);
      setProgress(null);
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
    setProgress(null);
  }

  async function save(values) {
    setError('');
    setSaving(true);
    try {
      const entry = await saveEntry({ ...values, photos: photosForServer(photos) });
      navigate(`/entry/${entry.id}`, { state: { message: t('newEntry.saved') } });
      return true;
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  const otherOption = (
    <Link to="/new" className="back">
      <ArrowLeft aria-hidden="true" size={18} />
      {t('newEntry.otherOption')}
    </Link>
  );

  if (mode === 'no-photo') {
    return (
      <section className="no-photo">
        {otherOption}
        <Typography variant="h1">{modeTitle}</Typography>
        <Message>{error}</Message>
        <EntryForm
          onSave={save}
          onCancel={() => navigate('/')}
          saving={saving}
          buttonText={t('newEntry.save')}
          checkSimilar
          ocrLabel={t('entryText.more')}
          ocrHelp={t('entryText.moreHelp')}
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
        <Typography variant="h1">{t('newEntry.check')}</Typography>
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
              waitingFor={photosUploading ? t('edit.photoUploading') : ''}
              changedOutside
              buttonText={t('newEntry.save')}
              checkSimilar
              ocrLabel={
                anyReadable ? t('entryForm.ocrLabel') : several ? t('entryText.fromPhotos') : t('entryText.fromPhoto')
              }
              ocrHelp={anyReadable ? t('newEntry.ocrHelp') : t('entryText.photosHelp')}
              ocrPlaceholder={anyReadable ? '' : t('newEntry.ocrPlaceholder')}
            />
          </Box>
        </Box>
      </section>
    );
  }

  return (
    <section>
      {otherOption}
      <Typography variant="h1">{modeTitle}</Typography>
      <Typography className="subtitle">{t(`newEntry.${modeKey}.subtitle`)}</Typography>

      <PickedPhotosGuard count={picked.length} />
      <form onSubmit={upload} className="upload-form">
        <DropZone
          id="photo"
          Icon={Camera}
          title={picked.length === 0 ? t('newEntry.dropTitle') : t('newEntry.picked', { count: picked.length })}
          note={picked.length ? t('newEntry.dropMore') : t('newEntry.dropNote', { mb: MAX_PHOTO_BYTES / 1024 / 1024 })}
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
          <Message>{t('newEntry.rejected', { count: rejected.length, files: rejected.join(' · ') })}</Message>
        )}
        <Message>{error}</Message>
        {uploading && <Loading>{progressText(t, progress, withOcr)}</Loading>}

        <ButtonRow>
          <Button
            type="submit"
            variant="contained"
            startIcon={withOcr ? <ScanText aria-hidden="true" size={18} /> : <ImagePlus aria-hidden="true" size={18} />}
            disabled={picked.length === 0 || uploading}
          >
            {withOcr ? t('newEntry.recognise') : t('newEntry.takeOver', { count: picked.length })}
          </Button>
        </ButtonRow>
      </form>
    </section>
  );
}

const progressText = (t, { n, count }, withOcr) => {
  const of = count > 1 ? t('newEntry.ofPhotos', { n, count }) : '';
  return t(withOcr ? 'newEntry.recognising' : 'newEntry.uploading', { of });
};
