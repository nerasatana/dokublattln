import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, LoaderCircle, TriangleAlert, Upload, X } from 'lucide-react';
import { photoUrl, uploadPhotoOnly } from '../api.js';
import { imageFileError } from '../helpers.js';
import { MAX_PHOTOS, MAX_PHOTO_BYTES } from '../../../shared/limits.js';
import PhotoViewer from './PhotoViewer.jsx';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import HelpText, { LimitHint } from './HelpText.jsx';
import IconAction from './IconAction.jsx';
import SecondaryButton from './SecondaryButton.jsx';
import { newKey, useUploadList } from './useUploadList.js';

// Items: { file } = saved, { inboxId } = newly uploaded. The first photo is the card image.
export default function PhotosField({ photos, setPhotos, locked, title = '' }) {
  const objectUrls = useRef([]);
  const [viewerIndex, setViewerIndex] = useState(null);
  const [dragging, setDragging] = useState(false);
  const shown = photos.filter((p) => !p.status);

  useEffect(() => () => objectUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const { inputRef, valid, full, handleFilesSelected, remove } = useUploadList({
    items: photos,
    setItems: setPhotos,
    max: MAX_PHOTOS,
    tooMany: `Höchstens ${MAX_PHOTOS} Fotos pro Eintrag.`,
    check: imageFileError,
    prepare: (file) => {
      const src = URL.createObjectURL(file);
      objectUrls.current.push(src);
      return { src };
    },
    upload: async (file) => ({ inboxId: (await uploadPhotoOnly(file)).inboxId }),
  });

  function move(key, delta) {
    setPhotos((prev) => {
      const list = [...prev];
      const from = list.findIndex((p) => p.key === key);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= list.length) return prev;
      [list[from], list[to]] = [list[to], list[from]];
      return list;
    });
  }

  const disabled = locked || full;

  // The whole area accepts dropped files; dragleave also fires when moving onto a child, so check the target
  const dropHandlers = {
    onDragOver: (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
      if (!disabled) setDragging(true);
    },
    onDragLeave: (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false);
    },
    onDrop: (e) => {
      e.preventDefault();
      setDragging(false);
      if (!disabled && e.dataTransfer.files.length) handleFilesSelected({ target: { files: e.dataTransfer.files } });
    },
  };

  const label = (i) => `Foto ${i + 1}${title ? ` zu „${title}“` : ''}`;

  return (
    <fieldset className="photos-field">
      <legend>Fotos</legend>
      <HelpText id="photos-help">
        Das erste Foto erscheint in der Übersicht. Bis zu {MAX_PHOTOS} Fotos (JPG, PNG oder WebP), je max.{' '}
        {MAX_PHOTO_BYTES / 1024 / 1024} MB.
      </HelpText>

      <div className={dragging ? 'photo-drop photo-drop-active' : 'photo-drop'} {...dropHandlers}>
        {photos.length > 0 ? (
          <List className="photo-grid" aria-live="polite">
            {photos.map((p, i) => (
              <ListItem key={p.key} className={p.status === 'error' ? 'photo-tile photo-tile-error' : 'photo-tile'}>
                {p.status === 'error' ? (
                  <span className="photo-tile-message">
                    <TriangleAlert aria-hidden="true" size={18} />
                    <span>
                      <strong>{p.name}</strong>: {p.error}
                    </span>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="photo-tile-image"
                    onClick={() => setViewerIndex(shown.indexOf(p))}
                    disabled={p.status === 'loading'}
                    aria-label={`${label(i)} vergrößern`}
                  >
                    <img src={p.src} alt="" />
                    {p.status === 'loading' && (
                      <span className="photo-tile-loading">
                        <LoaderCircle className="spinning" aria-hidden="true" size={22} />
                        <span className="sr-only">Wird hochgeladen …</span>
                      </span>
                    )}
                    {i === 0 && <span className="photo-tile-badge">Titelbild</span>}
                  </button>
                )}
                <Stack direction="row" className="photo-tile-actions">
                  {p.status !== 'error' && (
                    <>
                      <IconAction
                        label={`${label(i)} nach vorne`}
                        title="Nach vorne"
                        onClick={() => move(p.key, -1)}
                        disabled={locked || i === 0}
                      >
                        <ArrowLeft aria-hidden="true" size={16} />
                      </IconAction>
                      <IconAction
                        label={`${label(i)} nach hinten`}
                        title="Nach hinten"
                        onClick={() => move(p.key, 1)}
                        disabled={locked || i === photos.length - 1}
                      >
                        <ArrowRight aria-hidden="true" size={16} />
                      </IconAction>
                    </>
                  )}
                  <IconAction
                    tone="danger"
                    label={`${p.status === 'error' ? `Hinweis zu „${p.name}“` : label(i)} entfernen`}
                    title="Entfernen"
                    onClick={() => remove(p.key)}
                    disabled={locked || p.status === 'loading'}
                  >
                    <X aria-hidden="true" size={16} />
                  </IconAction>
                </Stack>
              </ListItem>
            ))}
          </List>
        ) : (
          <p className="photo-drop-empty">
            <ImagePlus aria-hidden="true" size={28} />
            Noch keine Fotos – hierher ziehen oder hochladen.
          </p>
        )}
        <div className="photo-drop-actions">
          <SecondaryButton
            component="label"
            className="photo-upload-button"
            startIcon={<Upload aria-hidden="true" size={16} />}
            disabled={disabled}
          >
            {valid.length ? 'Weitere Fotos hochladen' : 'Foto hochladen'}
            <input
              id="photo-picker"
              ref={inputRef}
              type="file"
              className="sr-only"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFilesSelected}
              disabled={disabled}
              aria-describedby="photos-help"
            />
          </SecondaryButton>
          <span className="photo-drop-hint">oder Fotos in diesen Bereich ziehen</span>
        </div>
      </div>
      {full && <LimitHint max={MAX_PHOTOS} what="Fotos" />}

      <PhotoViewer
        photos={shown.map((p) => ({ src: p.src, alt: label(photos.indexOf(p)) }))}
        index={viewerIndex}
        onIndexChange={setViewerIndex}
        onClose={() => setViewerIndex(null)}
      />
    </fieldset>
  );
}

export function photosForServer(photos) {
  return photos.filter((p) => !p.status).map((p) => (p.file ? { file: p.file } : { inboxId: p.inboxId }));
}

export function photosForForm(files = []) {
  return files.map((file) => ({ key: newKey(), file, src: photoUrl(file) }));
}

export function uploadedPhotosForForm(uploads) {
  return uploads.map(({ inboxId, src }) => ({ key: newKey(), inboxId, src }));
}
