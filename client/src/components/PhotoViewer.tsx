import { useEffect, useRef, useState, type KeyboardEvent, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, ExternalLink, RotateCcw, RotateCw, X } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import AppDialog from './AppDialog.tsx';
import IconAction from './IconAction.tsx';

// index = null → closed. ← / → switch photos; R / Shift+R rotate the view (the file stays unchanged).
export interface GalleryPhoto {
  src: string;
  alt: string;
  /** Smaller copy for printing */
  printSrc?: string;
}

interface PhotoViewerProps {
  photos: GalleryPhoto[];
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

const PhotoViewer = ({ photos, index, onIndexChange, onClose }: PhotoViewerProps) => {
  const { t } = useTranslation();
  const closeRef = useRef<HTMLButtonElement>(null);
  const photo = index == null ? null : (photos[index] ?? null);
  const count = photos.length;
  const [rotations, setRotations] = useState<Record<string, number>>({});
  const rotation = photo ? (rotations[photo.src] ?? 0) : 0;

  const close = () => {
    setRotations({});
    onClose();
  };

  const go = (delta: number) => onIndexChange(((index ?? 0) + delta + count) % count);
  const rotate = (delta: number) => {
    if (!photo) return;
    setRotations((r) => ({ ...r, [photo.src]: ((r[photo.src] ?? 0) + delta + 360) % 360 }));
  };

  const handleKey = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'r' || event.key === 'R') rotate(event.shiftKey ? -90 : 90);
    else if (count < 2) return;
    else if (event.key === 'ArrowLeft') go(-1);
    else if (event.key === 'ArrowRight') go(1);
    else return;
    event.preventDefault();
  };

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
          <Stack direction='row' className='photo-dialog-bar'>
            {count > 1 && (
              <Box className='photo-dialog-nav'>
                <IconAction label={t('photos.previous')} onClick={() => go(-1)}>
                  <ChevronLeft aria-hidden='true' size={20} />
                </IconAction>
                <Box component='span' aria-live='polite'>
                  {t('photos.position', { n: (index ?? 0) + 1, count })}
                </Box>
                <IconAction label={t('photos.next')} onClick={() => go(1)}>
                  <ChevronRight aria-hidden='true' size={20} />
                </IconAction>
              </Box>
            )}
            <Box className='photo-dialog-rotate'>
              <IconAction label={t('photos.rotateLeft')} title={t('photos.rotateLeftHint')} onClick={() => rotate(-90)}>
                <RotateCcw aria-hidden='true' size={20} />
              </IconAction>
              <IconAction
                label={t('photos.rotateRight')}
                title={t('photos.rotateRightHint')}
                onClick={() => rotate(90)}
              >
                <RotateCw aria-hidden='true' size={20} />
              </IconAction>
            </Box>
            <Button
              variant='outlined'
              color='inherit'
              size='small'
              href={photo.src}
              target='_blank'
              rel='noreferrer'
              startIcon={<ExternalLink aria-hidden='true' size={16} />}
            >
              {t('common.openInNewTab')}
            </Button>
            <Button
              ref={closeRef}
              variant='contained'
              size='small'
              startIcon={<X aria-hidden='true' size={16} />}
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
};

export default PhotoViewer;

const availableSpace = () => {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  return { w: window.innerWidth * 0.96 - 1.5 * rem, h: window.innerHeight * 0.96 - 5 * rem };
};

// Rotated by 90°/270°, a CSS transform keeps the unrotated layout box,
// so the box is computed here to make the turned image fit the dialog.
const RotatedImage = ({ photo, rotation }: { photo: GalleryPhoto; rotation: number }) => {
  const [natural, setNatural] = useState<{ src: string; w: number; h: number } | null>(null);
  const [space, setSpace] = useState(availableSpace);

  useEffect(() => {
    const onResize = () => setSpace(availableSpace());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const onLoad = (event: SyntheticEvent<HTMLImageElement>) =>
    setNatural({ src: photo.src, w: event.currentTarget.naturalWidth, h: event.currentTarget.naturalHeight });

  if (rotation === 0 || !natural || natural.src !== photo.src) {
    return <Box component='img' src={photo.src} alt={photo.alt} onLoad={onLoad} />;
  }

  const sideways = rotation % 180 !== 0;
  const boxW = sideways ? natural.h : natural.w;
  const boxH = sideways ? natural.w : natural.h;
  const scale = Math.min(1, space.w / boxW, space.h / boxH);
  return (
    <Box className='photo-dialog-rotated' style={{ width: boxW * scale, height: boxH * scale }}>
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
};
