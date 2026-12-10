import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArchiveRestore, ArrowLeft, Camera, Eye, FileText, Image, Paperclip, Trash2 } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import MuiLink from '@mui/material/Link';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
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
      <Link to='/' className='back'>
        <ArrowLeft aria-hidden='true' size={18} />
        {t('notFound.home')}
      </Link>

      <header className='detail-head'>
        <Box className='detail-title-block'>
          <Typography variant='h1'>{t('nav.trash')}</Typography>
          <Typography className='detail-date'>{t('trash.intro')}</Typography>
        </Box>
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
      </header>

      {success && (
        <Message kind='success'>
          {success.text}{' '}
          {success.link && (
            <Link to={success.link} className='message-link'>
              {t('trash.openEntry')}
            </Link>
          )}
        </Message>
      )}
      <Message>{error}</Message>

      {!content && !error && <Loading>{t('trash.loading')}</Loading>}

      {isEmpty && (
        <Box className='empty-state'>
          <Trash2 className='empty-icon' aria-hidden='true' size={40} />
          <Typography className='empty-title'>{t('trash.isEmpty')}</Typography>
        </Box>
      )}

      {content && content.entries.length > 0 && (
        <>
          <Typography variant='h2' className='section-title'>
            {t('trash.deletedEntries', { count: content.entries.length })}
          </Typography>
          <List className='trash-list'>
            {content.entries.map((e) => (
              <ListItem key={e.id} className='trash-item'>
                <Box className='trash-info'>
                  {e.category && <CategoryLabel name={e.category} />}
                  <ButtonBase className='trash-title trash-title-button' onClick={() => setPreview(e)}>
                    {e.title}
                  </ButtonBase>
                  <Box component='span' className='trash-meta'>
                    {e.deletedAt && t('trash.deletedOn', { date: formatDate(e.deletedAt) })}
                    {e.photoCount > 0 && (
                      <Box component='span' className='trash-symbol'>
                        <Camera aria-hidden='true' size={14} /> {t('trash.photos', { count: e.photoCount })}
                      </Box>
                    )}
                    {e.attachmentCount > 0 && (
                      <Box component='span' className='trash-symbol'>
                        <Paperclip aria-hidden='true' size={14} /> {t('card.pdfs', { count: e.attachmentCount })}
                      </Box>
                    )}
                  </Box>
                </Box>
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
                    <Box component='span' className='sr-only'>
                      {' '}
                      {e.title}
                    </Box>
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
                    <Box component='span' className='sr-only'>
                      {' '}
                      {e.title}
                    </Box>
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
                    <Box component='span' className='sr-only'>
                      {' '}
                      {e.title}
                    </Box>
                  </Button>
                </ButtonRow>
              </ListItem>
            ))}
          </List>
        </>
      )}

      {content && content.orphanFiles.length > 0 && (
        <>
          <Typography variant='h2' className='section-title'>
            {t('trash.removedFiles', { count: content.orphanFiles.length })}
          </Typography>
          <Typography className='hint trash-explanation'>{t('trash.removedFilesHint')}</Typography>
          <List className='trash-list'>
            {content.orphanFiles.map((p) => (
              <ListItem key={p.file} className='trash-item'>
                <Box className='trash-info'>
                  <MuiLink
                    href={trashFileUrl(p.file)}
                    target='_blank'
                    rel='noreferrer'
                    className='trash-title trash-file'
                  >
                    {p.kind === 'photo' ? (
                      <Image aria-hidden='true' size={16} />
                    ) : (
                      <FileText aria-hidden='true' size={16} />
                    )}{' '}
                    {p.file}
                  </MuiLink>
                  <Box component='span' className='trash-meta'>
                    {formatSize(p.size)} · {t('trash.removedOn', { date: formatDate(p.deletedAt) })}
                  </Box>
                </Box>
                <Button
                  variant='outlined'
                  color='error'
                  size='small'
                  startIcon={<Trash2 aria-hidden='true' size={16} />}
                  onClick={() => setQuestion({ kind: 'file', target: p })}
                  disabled={busy}
                >
                  {t('trashConfirm.confirm')}
                  <Box component='span' className='sr-only'>
                    {' '}
                    {p.file}
                  </Box>
                </Button>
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
