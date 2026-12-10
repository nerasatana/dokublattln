import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { TFunction } from 'i18next';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Camera, ImagePlus, ScanText } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { analyze, saveEntry, uploadPhotoOnly } from '../api.ts';
import { prepareImageForOcr } from '../prepareImage.ts';
import { errorMessage, imageFileError, usePageTitle } from '../helpers.ts';
import { MAX_PHOTOS, MAX_PHOTO_BYTES } from '#shared/limits.ts';
import Loading from '../components/Loading.tsx';
import Message from '../components/Message.tsx';
import EntryForm, { type EntryFormResult } from '../components/EntryForm.tsx';
import DropZone from '../components/DropZone.tsx';
import OcrResultNotice, { type OcrResult } from '../components/OcrResultNotice.tsx';
import PickedPhotos, { type PickedPhoto } from '../components/PickedPhotos.tsx';
import PhotosField, { photosForServer, uploadedPhotosForForm, type PhotoItem } from '../components/PhotosField.tsx';
import type { AnalyzeResult } from '#shared/types.ts';
import { useLeaveGuard } from '../components/useLeaveGuard.tsx';
import { newKey, pickFiles, usePreviewUrls } from '../components/useUploadList.ts';
import ButtonRow from '../components/ButtonRow.tsx';
import StyledBackLink from '../components/shared/StyledBackLink.tsx';
import StyledSubtitle from '../components/shared/StyledSubtitle.tsx';
import StyledUploadForm from './StyledNewEntry.tsx';
import { StyledFormColumn, StyledPhotoColumn, StyledSplitLayout } from '../components/shared/StyledSplitLayout.tsx';

// URL mode → message keys newEntry.<key>.title / .subtitle
const MODES = { photo: 'photo', 'no-photo': 'noPhoto', ocr: 'ocr' } as const;

type Progress = { n: number; count: number };

// Only mounted while photos are picked: the entry form brings its own guard, and the router allows one
const PickedPhotosGuard = ({ count }: { count: number }) => {
  const { t } = useTranslation();
  const { dialog } = useLeaveGuard(count > 0, t('newEntry.pickedNotTaken', { count }));
  return dialog;
};

const NewEntry = () => {
  const { t } = useTranslation();
  const { mode } = useParams();
  const modeKey = mode && Object.hasOwn(MODES, mode) ? MODES[mode as keyof typeof MODES] : undefined;
  const modeTitle = modeKey ? t(`newEntry.${modeKey}.title`) : '';
  usePageTitle(modeTitle || t('nav.newEntry'));
  const navigate = useNavigate();

  const [picked, setPicked] = useState<PickedPhoto[]>([]);
  const [rejected, setRejected] = useState<string[]>([]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<OcrResult | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const previewUrl = usePreviewUrls();

  if (!modeKey) return <Navigate to='/new' replace />;

  const withOcr = mode === 'ocr';
  const uploading = Boolean(progress);
  const photosUploading = photos.some((p) => p.status === 'loading');

  const handleFilesSelected = (event: ChangeEvent<HTMLInputElement>) => {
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
  };

  const upload = async (event: FormEvent) => {
    event.preventDefault();
    if (picked.length === 0) return setError(t('newEntry.pickFirst'));
    setError('');
    const responses: (AnalyzeResult & { src: string })[] = [];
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
      setError(errorMessage(err));
      setProgress(null);
      return;
    }
    const readable = responses.filter((r) => r.readable);
    const joinTexts = (list: string[]) => list.filter(Boolean).join('\n\n');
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
  };

  const save = async (values: EntryFormResult) => {
    setError('');
    setSaving(true);
    try {
      const entry = await saveEntry({ ...values, photos: photosForServer(photos) });
      navigate(`/entry/${entry.id}`, { state: { message: t('newEntry.saved') } });
      return true;
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  const otherOption = (
    <StyledBackLink to='/new'>
      <ArrowLeft aria-hidden='true' size={18} />
      {t('newEntry.otherOption')}
    </StyledBackLink>
  );

  if (mode === 'no-photo') {
    return (
      <Box component='section'>
        {otherOption}
        <Typography variant='h1'>{modeTitle}</Typography>
        <Message>{error}</Message>
        <StyledFormColumn narrow>
          <EntryForm
            initialValues={{}}
            onSave={save}
            onCancel={() => void navigate('/')}
            saving={saving}
            buttonText={t('newEntry.save')}
            checkSimilar
            ocrLabel={t('entryText.more')}
            ocrHelp={t('entryText.moreHelp')}
          />
        </StyledFormColumn>
      </Box>
    );
  }

  if (result) {
    const anyReadable = result.readableCount > 0;
    const several = result.total > 1;
    return (
      <section>
        {otherOption}
        <Typography variant='h1'>{t('newEntry.check')}</Typography>
        <Message>{error}</Message>

        <StyledSplitLayout>
          <StyledPhotoColumn as='div'>
            <PhotosField photos={photos} setPhotos={setPhotos} locked={saving} />
          </StyledPhotoColumn>

          <StyledFormColumn>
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
          </StyledFormColumn>
        </StyledSplitLayout>
      </section>
    );
  }

  return (
    <section>
      {otherOption}
      <Typography variant='h1'>{modeTitle}</Typography>
      {modeKey !== 'noPhoto' && <StyledSubtitle>{t(`newEntry.${modeKey}.subtitle`)}</StyledSubtitle>}

      <PickedPhotosGuard count={picked.length} />
      <StyledUploadForm onSubmit={upload}>
        <DropZone
          id='photo'
          Icon={Camera}
          title={picked.length === 0 ? t('newEntry.dropTitle') : t('newEntry.picked', { count: picked.length })}
          note={picked.length ? t('newEntry.dropMore') : t('newEntry.dropNote', { mb: MAX_PHOTO_BYTES / 1024 / 1024 })}
          accept='image/jpeg,image/png,image/webp'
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
        {progress && <Loading>{progressText(t, progress, withOcr)}</Loading>}

        <ButtonRow>
          <Button
            type='submit'
            variant='contained'
            startIcon={withOcr ? <ScanText aria-hidden='true' size={18} /> : <ImagePlus aria-hidden='true' size={18} />}
            disabled={picked.length === 0 || uploading}
          >
            {withOcr ? t('newEntry.recognise') : t('newEntry.takeOver', { count: picked.length })}
          </Button>
        </ButtonRow>
      </StyledUploadForm>
    </section>
  );
};

export default NewEntry;

const progressText = (t: TFunction, { n, count }: Progress, withOcr: boolean) => {
  const of = count > 1 ? t('newEntry.ofPhotos', { n, count }) : '';
  return t(withOcr ? 'newEntry.recognising' : 'newEntry.uploading', { of });
};
