import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, FileDown, Flag, Pencil, Trash2 } from 'lucide-react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { isNotFoundError, loadEntry, deleteEntry, photoUrl, printPhotoUrl, saveTask } from '../api.ts';
import { errorMessage, useFlashMessage, usePageTitle } from '../helpers.ts';
import Loading from '../components/Loading.tsx';
import Message from '../components/Message.tsx';
import PhotoGallery from '../components/PhotoGallery.tsx';
import Highlighted, { searchTerms } from '../components/Highlighted.tsx';
import AttachmentList from '../components/AttachmentList.tsx';
import EntryLinks from '../components/EntryLinks.tsx';
import EntryHeader from '../components/EntryHeader.tsx';
import ScrollToTop from '../components/ScrollToTop.tsx';
import DeleteEntryDialog from '../components/DeleteEntryDialog.tsx';
import { useEntryReview } from '../components/EntryReview.tsx';
import { useEntryPrint } from '../components/useEntryPrint.ts';
import MarkdownText from '../components/MarkdownText.tsx';
import { setTask } from '#shared/markdown.ts';
import NotFound from './NotFound.tsx';
import HitNavigator from '../components/HitNavigator.tsx';
import { PagerBar, PagerBottom, usePager, type PagerState } from '../components/Pager.tsx';
import type { Entry } from '#shared/types.ts';
import StyledBackLink from '../components/shared/StyledBackLink.tsx';
import { StyledBodyText, StyledPanel } from '../components/shared/StyledPanel.tsx';
import { StyledPhotoColumn } from '../components/shared/StyledSplitLayout.tsx';
import {
  StyledDetailActions,
  StyledDetailArticle,
  StyledDetailBar,
  StyledDetailBlocks,
  StyledPrintInfo,
} from './StyledDetail.tsx';

const Detail = () => {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const [searchParams] = useSearchParams();
  const searchText = searchParams.get('q') ?? '';
  const terms = useMemo(() => searchTerms(searchText), [searchText]);
  const message = useFlashMessage();
  const navigate = useNavigate();
  const location = useLocation();
  const pager = usePager(id, searchText);
  const locationState = location.state as PagerState | null;
  const returnTo = locationState?.pager?.returnTo;
  const homePage = locationState?.homePage;

  const [entry, setEntry] = useState<Entry | null>(null);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [success, setSuccess] = useState('');
  const [missing, setMissing] = useState(false);
  const [taskError, setTaskError] = useState('');
  const taskSaves = useRef(Promise.resolve());
  const printInfoRef = useRef<HTMLElement>(null);
  const articleRef = useRef<HTMLElement>(null);

  useEntryPrint(entry, printInfoRef);
  usePageTitle(entry?.title ?? (missing ? t('notFound.pageTitle') : undefined));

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
        else setError(errorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Shows the tick at once; saves run one after another so fast clicks don't overwrite each other.
  const toggleTask = (index: number, checked: boolean) => {
    if (!entry) return;
    const id = entry.id;
    const apply = (value: boolean) => (e: Entry | null) =>
      e?.id === id ? { ...e, ocrText: setTask(e.ocrText, index, value) ?? e.ocrText } : e;
    setTaskError('');
    setEntry(apply(checked));
    taskSaves.current = taskSaves.current
      .then(() => saveTask(id, index, checked))
      .then(
        (saved) => setEntry((e) => (e?.id === id ? { ...e, updated: saved.updated } : e)),
        (err) => {
          setEntry(apply(!checked));
          setTaskError(errorMessage(err));
        },
      );
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteEntry(id);
      void navigate('/', { state: { message: t('detail.movedToTrash', { title: entry?.title ?? '' }) } });
    } catch (err) {
      setConfirmDelete(false);
      setError(errorMessage(err));
      setDeleting(false);
    }
  };

  const review = useEntryReview({ entry, setEntry, setError, setSuccess });

  const backLink = (
    <StyledBackLink to={returnTo ?? (searchText ? `/?q=${encodeURIComponent(searchText)}` : (homePage ?? '/'))}>
      <ArrowLeft aria-hidden='true' size={18} />
      {returnTo || searchText
        ? t('detail.backToResults')
        : homePage && homePage !== '/'
          ? t('detail.backToList', { page: new URLSearchParams(homePage.split('?')[1]).get('page') ?? 1 })
          : t('notFound.home')}
    </StyledBackLink>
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
  if (!entry) return <Loading>{t('trashPreview.loading')}</Loading>;
  const switching = entry.id !== id;
  const photoCount = entry.photos.length;

  return (
    <StyledDetailArticle ref={articleRef} switching={switching} aria-busy={switching}>
      <StyledDetailBar>
        {backLink}
        <PagerBar info={pager} />
      </StyledDetailBar>
      <Message kind='success'>{success || message}</Message>
      <Message>{error}</Message>

      <EntryHeader entry={entry} terms={terms} />

      <StyledDetailActions role='group' aria-label={t('detail.actions')}>
        <Button
          component={Link}
          to={`/entry/${id}/edit${location.search}`}
          state={location.state}
          variant='contained'
          startIcon={<Pencil aria-hidden='true' size={16} />}
        >
          {t('common.edit')}
        </Button>
        <Button
          variant='outlined'
          color='inherit'
          onClick={() => window.print()}
          title={t('detail.savePdfHint')}
          startIcon={<FileDown aria-hidden='true' size={16} />}
        >
          {t('detail.savePdf')}
        </Button>
        {!entry.review && (
          <Button
            variant='outlined'
            color='inherit'
            onClick={review.openFlagDialog}
            startIcon={<Flag aria-hidden='true' size={16} />}
          >
            {t('detail.flag')}
          </Button>
        )}
        <Button
          variant='outlined'
          color='error'
          onClick={() => setConfirmDelete(true)}
          startIcon={<Trash2 aria-hidden='true' size={16} />}
        >
          {t('common.delete')}
        </Button>
      </StyledDetailActions>

      {review.notice}

      <StyledDetailBlocks>
        {photoCount > 0 && (
          <StyledPhotoColumn>
            <PhotoGallery
              key={entry.id}
              photos={entry.photos.map((file, i) => ({
                src: photoUrl(file),
                printSrc: printPhotoUrl(file),
                alt:
                  photoCount > 1
                    ? t('detail.photoNumbered', { n: i + 1, count: photoCount, title: entry.title })
                    : t('detail.photo', { title: entry.title }),
              }))}
            />
          </StyledPhotoColumn>
        )}

        {entry.attachments.length > 0 && (
          <StyledPanel component='section' variant='outlined' aria-labelledby='title-attachments'>
            <Typography variant='h2' id='title-attachments'>
              {t('attachments.label')}
            </Typography>
            <AttachmentList attachments={entry.attachments} terms={terms} />
          </StyledPanel>
        )}

        <StyledPanel component='section' variant='outlined' aria-labelledby='title-description'>
          <Typography variant='h2' id='title-description'>
            {t('entryForm.description')}
          </Typography>
          <StyledBodyText>
            {entry.description ? <Highlighted text={entry.description} terms={terms} /> : '–'}
          </StyledBodyText>
        </StyledPanel>

        <StyledPanel component='section' variant='outlined' aria-labelledby='title-text'>
          <Typography variant='h2' id='title-text'>
            {photoCount > 1 ? t('entryText.fromPhotos') : photoCount ? t('entryText.fromPhoto') : t('entryText.more')}
          </Typography>
          <MarkdownText text={entry.ocrText} terms={terms} onToggleTask={toggleTask} />
          <Message>{taskError}</Message>
        </StyledPanel>

        <EntryLinks
          entry={entry}
          terms={terms}
          onSaved={setEntry}
          onMessage={(text) => {
            setError('');
            setSuccess(text);
          }}
        />
      </StyledDetailBlocks>

      <StyledPrintInfo ref={printInfoRef} />

      <PagerBottom info={pager} />

      {terms.length > 0 && <HitNavigator key={searchText} containerRef={articleRef} searchText={searchText} />}

      {review.dialog}

      <ScrollToTop />

      <DeleteEntryDialog
        entry={entry}
        isOpen={confirmDelete}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </StyledDetailArticle>
  );
};

export default Detail;
