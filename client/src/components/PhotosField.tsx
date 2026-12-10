import { useState, type Dispatch, type DragEvent, type SetStateAction } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, ImagePlus, TriangleAlert, Upload, X } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { photoUrl, uploadPhotoOnly } from '../api.ts';
import { imageFileError } from '../helpers.ts';
import { MAX_PHOTOS, MAX_PHOTO_BYTES } from '#shared/limits.ts';
import PhotoViewer from './PhotoViewer.tsx';
import HelpText, { LimitHint } from './HelpText.tsx';
import IconAction from './IconAction.tsx';
import { newKey, usePreviewUrls, useUploadList, type UploadItem } from './useUploadList.ts';
import type { PhotoRequest } from '#shared/types.ts';
import StyledSpinner from './shared/StyledSpinner.tsx';
import StyledVisuallyHidden from './shared/StyledVisuallyHidden.tsx';
import { StyledFieldset, StyledLegend } from './shared/StyledFieldset.tsx';
import {
  StyledHiddenInput,
  StyledPhotoDrop,
  StyledPhotoDropActions,
  StyledPhotoDropEmpty,
  StyledPhotoDropHint,
  StyledPhotoGrid,
  StyledPhotoTile,
  StyledPhotoTileActions,
  StyledPhotoTileBadge,
  StyledPhotoTileImage,
  StyledPhotoTileLoading,
  StyledPhotoTileMessage,
} from './shared/StyledPhotoTiles.tsx';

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
    <StyledFieldset component='fieldset'>
      <StyledLegend component='legend'>{t('photos.label')}</StyledLegend>
      <HelpText id='photos-help'>{t('photos.help', { max: MAX_PHOTOS, mb: MAX_PHOTO_BYTES / 1024 / 1024 })}</HelpText>

      <StyledPhotoDrop active={dragging} {...dropHandlers}>
        {photos.length > 0 ? (
          <StyledPhotoGrid aria-live='polite'>
            {photos.map((p, i) => (
              <StyledPhotoTile key={p.key} failed={p.status === 'error'}>
                {p.status === 'error' ? (
                  <StyledPhotoTileMessage>
                    <TriangleAlert aria-hidden='true' size={18} />
                    <Box component='span'>
                      <Box component='strong'>{p.name}</Box>: {p.error}
                    </Box>
                  </StyledPhotoTileMessage>
                ) : (
                  <StyledPhotoTileImage
                    onClick={() => setViewerIndex(shown.indexOf(p))}
                    disabled={p.status === 'loading'}
                    aria-label={t('photos.enlargeNamed', { name: label(i) })}
                  >
                    <Box component='img' src={p.src} alt='' />
                    {p.status === 'loading' && (
                      <StyledPhotoTileLoading>
                        <StyledSpinner aria-hidden='true' size={22} />
                        <StyledVisuallyHidden component='span'>{t('photos.uploading')}</StyledVisuallyHidden>
                      </StyledPhotoTileLoading>
                    )}
                    {i === 0 && <StyledPhotoTileBadge>{t('photos.cover')}</StyledPhotoTileBadge>}
                  </StyledPhotoTileImage>
                )}
                <StyledPhotoTileActions>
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
                </StyledPhotoTileActions>
              </StyledPhotoTile>
            ))}
          </StyledPhotoGrid>
        ) : (
          <StyledPhotoDropEmpty>
            <ImagePlus aria-hidden='true' size={28} />
            {t('photos.empty')}
          </StyledPhotoDropEmpty>
        )}
        <StyledPhotoDropActions>
          <Button
            variant='outlined'
            color='inherit'
            component='label'
            startIcon={<Upload aria-hidden='true' size={16} />}
            disabled={disabled}
          >
            {valid.length ? t('photos.uploadMore') : t('photos.upload')}
            <StyledHiddenInput
              id='photo-picker'
              ref={inputRef}
              type='file'
              accept='image/jpeg,image/png,image/webp'
              multiple
              onChange={handleFilesSelected}
              disabled={disabled}
              aria-describedby='photos-help'
            />
          </Button>
          <StyledPhotoDropHint>{t('photos.dropHint')}</StyledPhotoDropHint>
        </StyledPhotoDropActions>
      </StyledPhotoDrop>
      {full && <LimitHint max={MAX_PHOTOS} kind='photos' />}

      <PhotoViewer
        photos={shown.map((p) => ({ src: p.src ?? '', alt: label(photos.indexOf(p)) }))}
        index={viewerIndex}
        onIndexChange={setViewerIndex}
        onClose={() => setViewerIndex(null)}
      />
    </StyledFieldset>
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
