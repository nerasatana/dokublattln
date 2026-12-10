import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { isNotFoundError, updateEntry, loadEntry, type ApiError } from '../api.ts';
import { errorMessage, usePageTitle } from '../helpers.ts';
import Loading from '../components/Loading.tsx';
import Message from '../components/Message.tsx';
import NotFound from './NotFound.tsx';
import EntryForm, { type EntryFormResult } from '../components/EntryForm.tsx';
import { attachmentsForForm } from '../components/AttachmentsField.tsx';
import PhotosField, { photosForForm, photosForServer, type PhotoItem } from '../components/PhotosField.tsx';
import type { Entry } from '#shared/types.ts';
import StyledBackLink from '../components/shared/StyledBackLink.tsx';
import { StyledFormColumn } from '../components/shared/StyledSplitLayout.tsx';
import { StyledConflictActions } from './StyledEdit.tsx';

const Edit = () => {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { state: origin, search } = useLocation();
  const returnTo = `/entry/${id}${search}`; // keep ?q=… (highlighting, paging)
  const [entry, setEntry] = useState<Entry | null>(null);
  const [missing, setMissing] = useState(false);
  usePageTitle(
    entry ? t('edit.pageTitle', { title: entry.title }) : missing ? t('notFound.pageTitle') : t('edit.title'),
  );
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(false);

  const load = useCallback(
    (isCancelled: () => boolean = () => false) => {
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
          else setError(errorMessage(err));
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

  const save = async (values: EntryFormResult) => {
    setError('');
    setSaving(true);
    try {
      await updateEntry(id, { ...values, photos: photosForServer(photos), version: entry?.version });
      navigate(returnTo, { state: { ...origin, message: t('edit.saved') } });
      return true;
    } catch (err) {
      setError(errorMessage(err));
      setConflict((err as ApiError).status === 409);
      setSaving(false);
    }
  };

  if (missing && !entry) return <NotFound />;
  if (error && !entry) {
    return (
      <section>
        <Message>{error}</Message>
        <Link to='/'>{t('notFound.home')}</Link>
      </section>
    );
  }
  if (!entry) return <Loading>{t('trashPreview.loading')}</Loading>;

  const hasPhotos = entry.photos.length > 0;
  const photosChanged =
    photos.some((p) => p.status === 'loading') ||
    JSON.stringify(photosForServer(photos)) !== JSON.stringify(entry.photos.map((file) => ({ file })));

  return (
    <section>
      <StyledBackLink to={returnTo} state={origin}>
        <ArrowLeft aria-hidden='true' size={18} />
        {t('edit.backToEntry')}
      </StyledBackLink>
      <Typography variant='h1'>{t('edit.title')}</Typography>
      <Message>{conflict ? <ConflictMessage error={error} id={id} onReload={() => load()} /> : error}</Message>

      <StyledFormColumn>
        <PhotosField photos={photos} setPhotos={setPhotos} locked={saving} title={entry.title} />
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
          waitingFor={photos.some((p) => p.status === 'loading') ? t('edit.photoUploading') : ''}
          buttonText={t('common.saveChanges')}
          ocrLabel={hasPhotos ? t('entryText.fromPhotos') : t('entryText.more')}
          ocrHelp={hasPhotos ? t('entryText.photosHelp') : t('entryText.moreHelp')}
        />
      </StyledFormColumn>
    </section>
  );
};

export default Edit;

const ConflictMessage = ({ error, id, onReload }: { error: string; id: string; onReload: () => void }) => {
  const { t } = useTranslation();
  return (
    <>
      {error} {t('edit.conflictHint')}
      <StyledConflictActions>
        <Button variant='outlined' color='inherit' size='small' onClick={onReload}>
          {t('edit.reload')}
        </Button>
        <Button color='inherit' size='small' href={`/entry/${encodeURIComponent(id)}`} target='_blank' rel='noopener'>
          {t('edit.viewInNewTab')}
        </Button>
      </StyledConflictActions>
    </>
  );
};
