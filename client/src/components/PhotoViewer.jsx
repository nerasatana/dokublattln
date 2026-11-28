import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, RotateCcw, RotateCw, X } from 'lucide-react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';

/**
 * Large view of one photo (<dialog>, Esc closes). index = null → closed; ← / → switch between photos.
 * The photo can be rotated in 90° steps (view only, the file stays unchanged); R / Shift+R rotate.
 */
export default function PhotoViewer({ photos, index, onIndexChange, onClose }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const photo = index == null ? null : photos[index];
  const count = photos.length;
  const [rotations, setRotations] = useState({}); // src → degrees (0/90/180/270), only while open
  const rotation = photo ? (rotations[photo.src] ?? 0) : 0;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (photo && !dialog.open) {
      dialog.showModal();
      closeRef.current?.focus(); // otherwise focus lands on the first link
    } else if (!photo && dialog.open) {
      dialog.close();
    }
  }, [photo]);

  const go = (delta) => onIndexChange((index + delta + count) % count);
  const rotate = (delta) =>
    setRotations((r) => ({ ...r, [photo.src]: ((r[photo.src] ?? 0) + delta + 360) % 360 }));

  function handleKey(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'r' || event.key === 'R') rotate(event.shiftKey ? -90 : 90);
    else if (count < 2) return;
    else if (event.key === 'ArrowLeft') go(-1);
    else if (event.key === 'ArrowRight') go(1);
    else return;
    event.preventDefault();
  }

  return (
    <dialog
      ref={dialogRef}
      className="photo-dialog"
      aria-label={photo?.alt}
      onClose={() => {
        setRotations({});
        onClose();
      }}
      onKeyDown={handleKey}
      onClick={(event) => event.target === dialogRef.current && dialogRef.current.close()}
    >
      {photo && (
        <>
          <Stack direction="row" className="photo-dialog-bar">
            {count > 1 && (
              <Box className="photo-dialog-nav">
                <button type="button" className="icon-button neutral" onClick={() => go(-1)} aria-label="Vorheriges Foto">
                  <ChevronLeft aria-hidden="true" size={20} />
                </button>
                <span aria-live="polite">
                  Foto {index + 1} von {count}
                </span>
                <button type="button" className="icon-button neutral" onClick={() => go(1)} aria-label="Nächstes Foto">
                  <ChevronRight aria-hidden="true" size={20} />
                </button>
              </Box>
            )}
            <Box className="photo-dialog-rotate">
              <button
                type="button"
                className="icon-button neutral"
                onClick={() => rotate(-90)}
                aria-label="Foto nach links drehen"
                title="Nach links drehen (Umschalt+R)"
              >
                <RotateCcw aria-hidden="true" size={20} />
              </button>
              <button
                type="button"
                className="icon-button neutral"
                onClick={() => rotate(90)}
                aria-label="Foto nach rechts drehen"
                title="Nach rechts drehen (R)"
              >
                <RotateCw aria-hidden="true" size={20} />
              </button>
            </Box>
            <a href={photo.src} target="_blank" rel="noreferrer" className="btn btn-secondary btn-small">
              <ExternalLink aria-hidden="true" size={16} />
              In neuem Tab öffnen
            </a>
            <button ref={closeRef} type="button" className="btn btn-small" onClick={() => dialogRef.current.close()}>
              <X aria-hidden="true" size={16} />
              Schließen
            </button>
          </Stack>
          <RotatedImage photo={photo} rotation={rotation} />
        </>
      )}
    </dialog>
  );
}

/** Space the dialog leaves for the image; same limits as `.photo-dialog img` in styles.css. */
function availableSpace() {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  return { w: window.innerWidth * 0.96 - 1.5 * rem, h: window.innerHeight * 0.96 - 5 * rem };
}

/**
 * Unrotated, the image is sized by CSS. Rotated by 90°/270°, a CSS transform alone keeps the
 * unrotated layout box, so the box is computed here to make the turned image fit the dialog.
 */
function RotatedImage({ photo, rotation }) {
  const [natural, setNatural] = useState(null); // { src, w, h } of the loaded image
  const [space, setSpace] = useState(availableSpace);

  useEffect(() => {
    const onResize = () => setSpace(availableSpace());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const onLoad = (event) =>
    setNatural({ src: photo.src, w: event.currentTarget.naturalWidth, h: event.currentTarget.naturalHeight });

  if (rotation === 0 || natural?.src !== photo.src) {
    return <img src={photo.src} alt={photo.alt} onLoad={onLoad} />;
  }

  const sideways = rotation % 180 !== 0;
  const boxW = sideways ? natural.h : natural.w;
  const boxH = sideways ? natural.w : natural.h;
  const scale = Math.min(1, space.w / boxW, space.h / boxH);
  return (
    <Box className="photo-dialog-rotated" style={{ width: boxW * scale, height: boxH * scale }}>
      <img
        src={photo.src}
        alt={photo.alt}
        onLoad={onLoad}
        style={{
          width: natural.w * scale,
          height: natural.h * scale,
          transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
        }}
      />
    </Box>
  );
}
