import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, LoaderCircle, TriangleAlert, X } from 'lucide-react';
import { photoUrl, uploadPhotoOnly } from '../api.js';
import { imageFileError } from '../helpers.js';
import { MAX_PHOTOS, MAX_PHOTO_BYTES } from '../../../shared/limits.js';
import DropZone from './DropZone.jsx';
import PhotoViewer from './PhotoViewer.jsx';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

let nextKey = 1;

// Items: { file } = saved, { inboxId } = newly uploaded, status 'loading' | 'error'; src = image URL.
// Like AttachmentsField, setPhotos takes an updater function. The first photo is the card image.
export default function PhotosField({ photos, setPhotos, locked, title = '' }) {
  const inputRef = useRef(null);
  const objectUrls = useRef([]);
  const [viewerIndex, setViewerIndex] = useState(null);
  const valid = photos.filter((p) => p.status !== 'error');
  const full = valid.length >= MAX_PHOTOS;
  const shown = photos.filter((p) => !p.status);

  useEffect(() => () => objectUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const updateItem = (key, changes) => setPhotos((prev) => prev.map((p) => (p.key === key ? { ...p, ...changes } : p)));

  async function upload(file, key) {
    try {
      const { inboxId } = await uploadPhotoOnly(file);
      updateItem(key, { status: undefined, inboxId });
    } catch (err) {
      updateItem(key, { status: 'error', error: err.message });
    }
  }

  function handleFilesSelected(event) {
    const fileList = [...(event.target.files ?? [])];
    event.target.value = ''; // allow picking the same file again
    let remaining = MAX_PHOTOS - valid.length;

    const added = fileList.map((file) => {
      const item = { key: nextKey++, name: file.name };
      const error = imageFileError(file) || (remaining <= 0 && `Höchstens ${MAX_PHOTOS} Fotos pro Eintrag.`);
      if (error) return { ...item, status: 'error', error };
      remaining--;
      const src = URL.createObjectURL(file);
      objectUrls.current.push(src);
      return { ...item, status: 'loading', src, file };
    });

    setPhotos((prev) => [...prev, ...added.map(({ file, ...rest }) => rest)]);
    for (const p of added) if (p.status === 'loading') upload(p.file, p.key);
  }

  function remove(key) {
    setPhotos((prev) => prev.filter((p) => p.key !== key));
    inputRef.current?.focus(); // don't lose focus into nowhere
  }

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

  const label = (i) => `Foto ${i + 1}${title ? ` zu „${title}“` : ''}`;

  return (
    <fieldset className="photos-field">
      <legend>Fotos</legend>
      <Typography variant="body1" id="photos-help" className="field-help">
        Das erste Foto erscheint in der Übersicht. Bis zu {MAX_PHOTOS} Fotos (JPG, PNG oder WebP), je max.{' '}
        {MAX_PHOTO_BYTES / 1024 / 1024} MB.
      </Typography>

      {photos.length > 0 && (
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
                    <button
                      type="button"
                      className="icon-button neutral"
                      onClick={() => move(p.key, -1)}
                      disabled={locked || i === 0}
                      aria-label={`${label(i)} nach vorne`}
                      title="Nach vorne"
                    >
                      <ArrowLeft aria-hidden="true" size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-button neutral"
                      onClick={() => move(p.key, 1)}
                      disabled={locked || i === photos.length - 1}
                      aria-label={`${label(i)} nach hinten`}
                      title="Nach hinten"
                    >
                      <ArrowRight aria-hidden="true" size={16} />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => remove(p.key)}
                  disabled={locked || p.status === 'loading'}
                  aria-label={`${p.status === 'error' ? `Hinweis zu „${p.name}“` : label(i)} entfernen`}
                  title="Entfernen"
                >
                  <X aria-hidden="true" size={16} />
                </button>
              </Stack>
            </ListItem>
          ))}
        </List>
      )}

      <DropZone
        id="photo-picker"
        ref={inputRef}
        Icon={ImagePlus}
        compact
        title={valid.length ? 'Weitere Fotos hinzufügen oder hierher ziehen' : 'Fotos hinzufügen oder hierher ziehen'}
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={handleFilesSelected}
        disabled={locked || full}
        aria-describedby="photos-help"
      />
      {full && <Typography variant="body1" className="field-help">Die Höchstzahl von {MAX_PHOTOS} Fotos ist erreicht.</Typography>}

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
  return files.map((file) => ({ key: nextKey++, file, src: photoUrl(file) }));
}

/** For photos uploaded elsewhere (new-entry page): { inboxId, src } */
export function uploadedPhotosForForm(uploads) {
  return uploads.map(({ inboxId, src }) => ({ key: nextKey++, inboxId, src }));
}
