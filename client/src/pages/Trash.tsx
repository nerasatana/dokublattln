import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArchiveRestore, ArrowLeft, Camera, Eye, FileText, Image, Paperclip, Trash2 } from 'lucide-react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { purgeTrashEntry, loadTrash, emptyTrash, purgeTrashFile, restoreFromTrash, trashFileUrl } from '../api.ts';
import { errorMessage, formatDate, formatSize, usePageTitle } from '../helpers.ts';
import { CategoryLabel } from '../categoryStyle.tsx';
import Loading from '../components/Loading.tsx';
import Message from '../components/Message.tsx';
import TrashConfirmDialog, { type TrashQuestion } from '../components/TrashConfirmDialog.tsx';
import TrashPreview from '../components/TrashPreview.tsx';
import ButtonRow from '../components/ButtonRow.tsx';
import type { TrashContents, TrashEntrySummary } from '#shared/types.ts';
import StyledBackLink from '../components/shared/StyledBackLink.tsx';
import StyledEmptyState from '../components/shared/StyledEmptyState.tsx';
import { StyledPageHead, StyledPageTitleBlock } from '../components/shared/StyledPageHead.tsx';
import StyledSectionTitle from '../components/shared/StyledSectionTitle.tsx';
import StyledVisuallyHidden from '../components/shared/StyledVisuallyHidden.tsx';
import {
  StyledMessageLink,
  StyledTrashExplanation,
  StyledTrashFile,
  StyledTrashInfo,
  StyledTrashItem,
  StyledTrashList,
  StyledTrashMeta,
  StyledTrashSymbol,
  StyledTrashTitle,
} from './StyledTrash.tsx';

type Success = { text: string; link?: string };

const Trash = () => {
  const { t } = useTranslation();
  usePageTitle(t('nav.trash'));
  const [content, setContent] = useState<TrashContents | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<Success | null>(null);
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState<TrashQuestion | null>(null);
  const [preview, setPreview] = useState<TrashEntrySummary | null>(null);

  const load = async () => {
    try {
      setContent(await loadTrash());
    } catch (err) {
      setError(errorMessage(err));
    }
  };
  useEffect(() => {
    load();
  }, []);

  const perform = async (action: () => Promise<unknown>, successMessage: Success) => {
    setBusy(true);
    setError('');
    setSuccess(null);
    try {
      await action();
      setSuccess(successMessage);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
      setQuestion(null);
      await load();
    }
  };

  const restore = (e: TrashEntrySummary) =>
    perform(() => restoreFromTrash(e.id), {
      text: t('trash.restored', { title: e.title }),
      link: `/entry/${e.id}`,
    });

  const confirmed = () => {
    if (!question) return;
    if (question.kind === 'entry') {
      const { id, title } = question.target;
      perform(() => purgeTrashEntry(id), { text: t('trash.purged', { title }) });
    } else if (question.kind === 'file') {
      const { kind, file } = question.target;
      const text = t(kind === 'photo' ? 'trash.photoPurged' : 'trash.pdfPurged');
      perform(() => purgeTrashFile(file), { text });
    } else {
      perform(() => emptyTrash(), { text: t('trash.emptied') });
    }
  };

  const isEmpty = content && content.entries.length === 0 && content.orphanFiles.length === 0;

  return (
    <section>
      <StyledBackLink to='/'>
        <ArrowLeft aria-hidden='true' size={18} />
        {t('notFound.home')}
      </StyledBackLink>

      <StyledPageHead>
        <StyledPageTitleBlock>
          <Typography variant='h1'>{t('nav.trash')}</Typography>
          <Typography variant='body2' color='text.secondary'>
            {t('trash.intro')}
          </Typography>
        </StyledPageTitleBlock>
        {content && !isEmpty && (
          <Button
            variant='outlined'
            color='error'
            startIcon={<Trash2 aria-hidden='true' size={16} />}
            onClick={() => setQuestion({ kind: 'empty' })}
          >
            {t('trash.empty')}
          </Button>
        )}
      </StyledPageHead>

      {success && (
        <Message kind='success'>
          {success.text}{' '}
          {success.link && <StyledMessageLink to={success.link}>{t('trash.openEntry')}</StyledMessageLink>}
        </Message>
      )}
      <Message>{error}</Message>

      {!content && !error && <Loading>{t('trash.loading')}</Loading>}

      {isEmpty && (
        <StyledEmptyState variant='outlined'>
          <Trash2 aria-hidden='true' size={40} />
          <Typography variant='h6' component='p'>
            {t('trash.isEmpty')}
          </Typography>
        </StyledEmptyState>
      )}

      {content && content.entries.length > 0 && (
        <>
          <StyledSectionTitle variant='overline' component='h2'>
            {t('trash.deletedEntries', { count: content.entries.length })}
          </StyledSectionTitle>
          <StyledTrashList>
            {content.entries.map((e) => (
              <StyledTrashItem key={e.id}>
                <StyledTrashInfo>
                  {e.category && <CategoryLabel name={e.category} />}
                  <StyledTrashTitle onClick={() => setPreview(e)}>{e.title}</StyledTrashTitle>
                  <StyledTrashMeta component='span' variant='body2'>
                    {e.deletedAt && t('trash.deletedOn', { date: formatDate(e.deletedAt) })}
                    {e.photoCount > 0 && (
                      <StyledTrashSymbol>
                        <Camera aria-hidden='true' size={14} /> {t('trash.photos', { count: e.photoCount })}
                      </StyledTrashSymbol>
                    )}
                    {e.attachmentCount > 0 && (
                      <StyledTrashSymbol>
                        <Paperclip aria-hidden='true' size={14} /> {t('card.pdfs', { count: e.attachmentCount })}
                      </StyledTrashSymbol>
                    )}
                  </StyledTrashMeta>
                </StyledTrashInfo>
                <ButtonRow>
                  <Button
                    variant='outlined'
                    color='inherit'
                    size='small'
                    startIcon={<Eye aria-hidden='true' size={16} />}
                    onClick={() => setPreview(e)}
                    disabled={busy}
                  >
                    {t('trash.view')}
                    <StyledVisuallyHidden component='span'> {e.title}</StyledVisuallyHidden>
                  </Button>
                  <Button
                    variant='outlined'
                    color='inherit'
                    size='small'
                    startIcon={<ArchiveRestore aria-hidden='true' size={16} />}
                    onClick={() => restore(e)}
                    disabled={busy}
                  >
                    {t('trash.restore')}
                    <StyledVisuallyHidden component='span'> {e.title}</StyledVisuallyHidden>
                  </Button>
                  <Button
                    variant='outlined'
                    color='error'
                    size='small'
                    startIcon={<Trash2 aria-hidden='true' size={16} />}
                    onClick={() => setQuestion({ kind: 'entry', target: e })}
                    disabled={busy}
                  >
                    {t('trashConfirm.confirm')}
                    <StyledVisuallyHidden component='span'> {e.title}</StyledVisuallyHidden>
                  </Button>
                </ButtonRow>
              </StyledTrashItem>
            ))}
          </StyledTrashList>
        </>
      )}

      {content && content.orphanFiles.length > 0 && (
        <>
          <StyledSectionTitle variant='overline' component='h2'>
            {t('trash.removedFiles', { count: content.orphanFiles.length })}
          </StyledSectionTitle>
          <StyledTrashExplanation>{t('trash.removedFilesHint')}</StyledTrashExplanation>
          <StyledTrashList>
            {content.orphanFiles.map((p) => (
              <StyledTrashItem key={p.file}>
                <StyledTrashInfo>
                  <StyledTrashFile href={trashFileUrl(p.file)} target='_blank' rel='noreferrer'>
                    {p.kind === 'photo' ? (
                      <Image aria-hidden='true' size={16} />
                    ) : (
                      <FileText aria-hidden='true' size={16} />
                    )}{' '}
                    {p.file}
                  </StyledTrashFile>
                  <StyledTrashMeta component='span' variant='body2'>
                    {formatSize(p.size)} · {t('trash.removedOn', { date: formatDate(p.deletedAt) })}
                  </StyledTrashMeta>
                </StyledTrashInfo>
                <Button
                  variant='outlined'
                  color='error'
                  size='small'
                  startIcon={<Trash2 aria-hidden='true' size={16} />}
                  onClick={() => setQuestion({ kind: 'file', target: p })}
                  disabled={busy}
                >
                  {t('trashConfirm.confirm')}
                  <StyledVisuallyHidden component='span'> {p.file}</StyledVisuallyHidden>
                </Button>
              </StyledTrashItem>
            ))}
          </StyledTrashList>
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
          setPreview(null);
          setQuestion({ kind: 'entry', target: e });
        }}
      />

      <TrashConfirmDialog
        question={question}
        content={content}
        busy={busy}
        onConfirm={confirmed}
        onCancel={() => setQuestion(null)}
      />
    </section>
  );
};

export default Trash;
