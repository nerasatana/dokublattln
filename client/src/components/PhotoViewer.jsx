import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, RotateCcw, RotateCw, X } from 'lucide-react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import AppDialog from './AppDialog.jsx';
import IconAction from './IconAction.jsx';
import SecondaryButton from './SecondaryButton.jsx';

/**
 * Large view of one photo (AppDialog; Esc or a click next to the photo closes it). index = null → closed;
 * ← / → switch between photos.
 * The photo can be rotated in 90° steps (view only, the file stays unchanged); R / Shift+R rotate.
 */
export default function PhotoViewer({ photos, index, onIndexChange, onClose }) {
  const closeRef = useRef(null);
  const photo = index == null ? null : photos[index];
  const count = photos.length;
  const [rotations, setRotations] = useState({}); // src → degrees (0/90/180/270), only while open
  const rotation = photo ? (rotations[photo.src] ?? 0) : 0;

  // Rotations only last while the viewer is open
  function close() {
    setRotations({});
    onClose();
  }

  const go = (delta) => onIndexChange((index + delta + count) % count);
  const rotate = (delta) => setRotations((r) => ({ ...r, [photo.src]: ((r[photo.src] ?? 0) + delta + 360) % 360 }));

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
    <AppDialog
      open={photo}
      onClose={close}
      // Focus on "Schließen" – otherwise it would land on the first button
      initialFocusRef={closeRef}
      onKeyDown={handleKey}
      maxWidth={false}
      // .photo-dialog in styles.css sizes the box and the image (up to 96 % of the window)
      paperProps={{ className: 'photo-dialog', 'aria-label': photo?.alt }}
      paperSx={{ m: 0, border: 'none', boxShadow: 'none' }}
      backdropSx={{
        '&:not(.MuiBackdrop-invisible)': { backgroundColor: 'rgb(2 6 23 / 0.8)', backdropFilter: 'blur(3px)' },
      }}
    >
      {photo && (
        <>
          <Stack direction="row" className="photo-dialog-bar">
            {count > 1 && (
              <Box className="photo-dialog-nav">
                <IconAction label="Vorheriges Foto" onClick={() => go(-1)}>
                  <ChevronLeft aria-hidden="true" size={20} />
                </IconAction>
                <span aria-live="polite">
                  Foto {index + 1} von {count}
                </span>
                <IconAction label="Nächstes Foto" onClick={() => go(1)}>
                  <ChevronRight aria-hidden="true" size={20} />
                </IconAction>
              </Box>
            )}
            <Box className="photo-dialog-rotate">
              <IconAction
                label="Foto nach links drehen"
                title="Nach links drehen (Umschalt+R)"
                onClick={() => rotate(-90)}
              >
                <RotateCcw aria-hidden="true" size={20} />
              </IconAction>
              <IconAction label="Foto nach rechts drehen" title="Nach rechts drehen (R)" onClick={() => rotate(90)}>
                <RotateCw aria-hidden="true" size={20} />
              </IconAction>
            </Box>
            <SecondaryButton
              size="small"
              href={photo.src}
              target="_blank"
              rel="noreferrer"
              startIcon={<ExternalLink aria-hidden="true" size={16} />}
            >
              In neuem Tab öffnen
            </SecondaryButton>
            <Button
              ref={closeRef}
              variant="contained"
              size="small"
              startIcon={<X aria-hidden="true" size={16} />}
              onClick={close}
            >
              Schließen
            </Button>
          </Stack>
          <RotatedImage photo={photo} rotation={rotation} />
        </>
      )}
    </AppDialog>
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
