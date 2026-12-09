import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, ExternalLink, RotateCcw, RotateCw, X } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import AppDialog from './AppDialog.jsx';
import IconAction from './IconAction.jsx';
import SecondaryButton from './SecondaryButton.jsx';

// index = null → closed. ← / → switch photos; R / Shift+R rotate the view (the file stays unchanged).
export default function PhotoViewer({ photos, index, onIndexChange, onClose }) {
  const { t } = useTranslation();
  const closeRef = useRef(null);
  const photo = index == null ? null : photos[index];
  const count = photos.length;
  const [rotations, setRotations] = useState({});
  const rotation = photo ? (rotations[photo.src] ?? 0) : 0;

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
      initialFocusRef={closeRef}
      onKeyDown={handleKey}
      maxWidth={false}
      paperProps={{ className: 'photo-dialog', 'aria-label': photo?.alt }}
      paperSx={{ m: 0, border: 'none', boxShadow: 'none' }}
      backdropSx={{
        '&:not(.MuiBackdrop-invisible)': { backgroundColor: 'var(--backdrop-strong)', backdropFilter: 'blur(3px)' },
      }}
    >
      {photo && (
        <>
          <Stack direction="row" className="photo-dialog-bar">
            {count > 1 && (
              <Box className="photo-dialog-nav">
                <IconAction label={t('photos.previous')} onClick={() => go(-1)}>
                  <ChevronLeft aria-hidden="true" size={20} />
                </IconAction>
                <Box component="span" aria-live="polite">
                  {t('photos.position', { n: index + 1, count })}
                </Box>
                <IconAction label={t('photos.next')} onClick={() => go(1)}>
                  <ChevronRight aria-hidden="true" size={20} />
                </IconAction>
              </Box>
            )}
            <Box className="photo-dialog-rotate">
              <IconAction label={t('photos.rotateLeft')} title={t('photos.rotateLeftHint')} onClick={() => rotate(-90)}>
                <RotateCcw aria-hidden="true" size={20} />
              </IconAction>
              <IconAction
                label={t('photos.rotateRight')}
                title={t('photos.rotateRightHint')}
                onClick={() => rotate(90)}
              >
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
              {t('common.openInNewTab')}
            </SecondaryButton>
            <Button
              ref={closeRef}
              variant="contained"
              size="small"
              startIcon={<X aria-hidden="true" size={16} />}
              onClick={close}
            >
              {t('common.close')}
            </Button>
          </Stack>
          <RotatedImage photo={photo} rotation={rotation} />
        </>
      )}
    </AppDialog>
  );
}

function availableSpace() {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  return { w: window.innerWidth * 0.96 - 1.5 * rem, h: window.innerHeight * 0.96 - 5 * rem };
}

// Rotated by 90°/270°, a CSS transform keeps the unrotated layout box,
// so the box is computed here to make the turned image fit the dialog.
function RotatedImage({ photo, rotation }) {
  const [natural, setNatural] = useState(null);
  const [space, setSpace] = useState(availableSpace);

  useEffect(() => {
    const onResize = () => setSpace(availableSpace());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const onLoad = (event) =>
    setNatural({ src: photo.src, w: event.currentTarget.naturalWidth, h: event.currentTarget.naturalHeight });

  if (rotation === 0 || natural?.src !== photo.src) {
    return <Box component="img" src={photo.src} alt={photo.alt} onLoad={onLoad} />;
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
