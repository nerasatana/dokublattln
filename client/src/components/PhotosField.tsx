import { useState, type Dispatch, type DragEvent, type SetStateAction } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, ImagePlus, LoaderCircle, TriangleAlert, Upload, X } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { photoUrl, uploadPhotoOnly } from '../api.ts';
import { imageFileError } from '../helpers.ts';
import { MAX_PHOTOS, MAX_PHOTO_BYTES } from '#shared/limits.ts';
import PhotoViewer from './PhotoViewer.tsx';
import HelpText, { LimitHint } from './HelpText.tsx';
import IconAction from './IconAction.tsx';
import { newKey, usePreviewUrls, useUploadList, type UploadItem } from './useUploadList.ts';
import type { PhotoRequest } from '#shared/types.ts';

/** A photo in the form: `file` = saved, `inboxId` = newly uploaded; src for the preview. */
export interface PhotoItem extends UploadItem {
  file?: string;
  inboxId?: string;
  src?: string;
}

interface PhotosFieldProps {
  photos: PhotoItem[];
  setPhotos: Dispatch<SetStateAction<PhotoItem[]>>;
  locked: boolean;
  title?: string;
}

// Items: { file } = saved, { inboxId } = newly uploaded. The first photo is the card image.
const PhotosField = ({ photos, setPhotos, locked, title = '' }: PhotosFieldProps) => {
  const { t } = useTranslation();
  const previewUrl = usePreviewUrls();
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const shown = photos.filter((p) => !p.status);

  const { inputRef, valid, full, addFiles, handleFilesSelected, remove } = useUploadList<PhotoItem>({
    items: photos,
    setItems: setPhotos,
    max: MAX_PHOTOS,
    tooMany: t('photos.tooMany', { max: MAX_PHOTOS }),
    check: imageFileError,
    prepare: (file) => ({ src: previewUrl(file) }),
    upload: async (file) => ({ inboxId: (await uploadPhotoOnly(file)).inboxId }),
  });

  const move = (key: number, delta: number) => {
    setPhotos((prev) => {
      const list = [...prev];
      const from = list.findIndex((p) => p.key === key);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= list.length) return prev;
      [list[from], list[to]] = [list[to] as PhotoItem, list[from] as PhotoItem];
      return list;
    });
  };

  const disabled = locked || full;

  // The whole area accepts dropped files; dragleave also fires when moving onto a child, so check the target
  const dropHandlers = {
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
      if (!disabled) setDragging(true);
    },
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setDragging(false);
      if (!disabled && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
    },
  };

  const label = (i: number) =>
    title ? t('photos.numberedOf', { n: i + 1, title }) : t('photos.numbered', { n: i + 1 });

  return (
    <FormControl component='fieldset' className='photos-field'>
      <FormLabel component='legend'>{t('photos.label')}</FormLabel>
      <HelpText id='photos-help'>{t('photos.help', { max: MAX_PHOTOS, mb: MAX_PHOTO_BYTES / 1024 / 1024 })}</HelpText>

      <Box className={dragging ? 'photo-drop photo-drop-active' : 'photo-drop'} {...dropHandlers}>
        {photos.length > 0 ? (
          <List className='photo-grid' aria-live='polite'>
            {photos.map((p, i) => (
              <ListItem key={p.key} className={p.status === 'error' ? 'photo-tile photo-tile-error' : 'photo-tile'}>
                {p.status === 'error' ? (
                  <Box component='span' className='photo-tile-message'>
                    <TriangleAlert aria-hidden='true' size={18} />
                    <Box component='span'>
                      <strong>{p.name}</strong>: {p.error}
                    </Box>
                  </Box>
                ) : (
                  <ButtonBase
                    className='photo-tile-image'
                    onClick={() => setViewerIndex(shown.indexOf(p))}
                    disabled={p.status === 'loading'}
                    aria-label={t('photos.enlargeNamed', { name: label(i) })}
                  >
                    <Box component='img' src={p.src} alt='' />
                    {p.status === 'loading' && (
                      <Box component='span' className='photo-tile-loading'>
                        <LoaderCircle className='spinning' aria-hidden='true' size={22} />
                        <Box component='span' className='sr-only'>
                          {t('photos.uploading')}
                        </Box>
                      </Box>
                    )}
                    {i === 0 && (
                      <Box component='span' className='photo-tile-badge'>
                        {t('photos.cover')}
                      </Box>
                    )}
                  </ButtonBase>
                )}
                <Stack direction='row' className='photo-tile-actions'>
                  {p.status !== 'error' && (
                    <>
                      <IconAction
                        label={t('photos.moveForwardNamed', { name: label(i) })}
                        title={t('photos.moveForward')}
                        onClick={() => move(p.key, -1)}
                        disabled={locked || i === 0}
                      >
                        <ArrowLeft aria-hidden='true' size={16} />
                      </IconAction>
                      <IconAction
                        label={t('photos.moveBackNamed', { name: label(i) })}
                        title={t('photos.moveBack')}
                        onClick={() => move(p.key, 1)}
                        disabled={locked || i === photos.length - 1}
                      >
                        <ArrowRight aria-hidden='true' size={16} />
                      </IconAction>
                    </>
                  )}
                  <IconAction
                    tone='danger'
                    label={
                      p.status === 'error'
                        ? t('photos.removeNotice', { name: p.name })
                        : t('photos.removeNamed', { name: label(i) })
                    }
                    title={t('common.remove')}
                    onClick={() => remove(p.key)}
                    disabled={locked || p.status === 'loading'}
                  >
                    <X aria-hidden='true' size={16} />
                  </IconAction>
                </Stack>
              </ListItem>
            ))}
          </List>
        ) : (
          <Typography className='photo-drop-empty'>
            <ImagePlus aria-hidden='true' size={28} />
            {t('photos.empty')}
          </Typography>
        )}
        <Box className='photo-drop-actions'>
          <Button
            variant='outlined'
            color='inherit'
            component='label'
            className='photo-upload-button'
            startIcon={<Upload aria-hidden='true' size={16} />}
            disabled={disabled}
          >
            {valid.length ? t('photos.uploadMore') : t('photos.upload')}
            <input
              id='photo-picker'
              ref={inputRef}
              type='file'
              className='sr-only'
              accept='image/jpeg,image/png,image/webp'
              multiple
              onChange={handleFilesSelected}
              disabled={disabled}
              aria-describedby='photos-help'
            />
          </Button>
          <Box component='span' className='photo-drop-hint'>
            {t('photos.dropHint')}
          </Box>
        </Box>
      </Box>
      {full && <LimitHint max={MAX_PHOTOS} kind='photos' />}

      <PhotoViewer
        photos={shown.map((p) => ({ src: p.src ?? '', alt: label(photos.indexOf(p)) }))}
        index={viewerIndex}
        onIndexChange={setViewerIndex}
        onClose={() => setViewerIndex(null)}
      />
    </FormControl>
  );
};

export default PhotosField;

export const photosForServer = (photos: PhotoItem[]): PhotoRequest[] => {
  return photos.filter((p) => !p.status).map((p) => (p.file ? { file: p.file } : { inboxId: p.inboxId ?? '' }));
};

export const photosForForm = (files: string[] = []): PhotoItem[] => {
  return files.map((file) => ({ key: newKey(), file, src: photoUrl(file) }));
};

export const uploadedPhotosForForm = (uploads: { inboxId: string; src: string }[]): PhotoItem[] => {
  return uploads.map(({ inboxId, src }) => ({ key: newKey(), inboxId, src }));
};
