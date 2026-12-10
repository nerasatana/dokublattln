import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Maximize2 } from 'lucide-react';
import Box from '@mui/material/Box';
import ListItem from '@mui/material/ListItem';
import PhotoViewer, { type GalleryPhoto } from './PhotoViewer.tsx';
import StyledVisuallyHidden from './shared/StyledVisuallyHidden.tsx';
import {
  StyledGallery,
  StyledPhotoButton,
  StyledPhotoHint,
  StyledPrintPhotos,
  StyledThumb,
  StyledThumbs,
} from './StyledPhotoGallery.tsx';

const PhotoGallery = ({ photos }: { photos: GalleryPhoto[] }) => {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(0);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const current = photos[selected] ?? photos[0];
  if (!current) return null;
  const multiple = photos.length > 1;

  return (
    <StyledGallery>
      <StyledPhotoButton onClick={() => setViewerIndex(selected)}>
        <Box component='img' src={current.src} alt={current.alt} />
        <StyledPhotoHint>
          <Maximize2 aria-hidden='true' size={14} />
          <StyledVisuallyHidden component='span'>
            {multiple ? t('photos.enlargeNumbered', { n: selected + 1, count: photos.length }) : t('photos.enlarge')}
          </StyledVisuallyHidden>
        </StyledPhotoHint>
      </StyledPhotoButton>

      {multiple && (
        <StyledThumbs aria-label={t('photos.all')}>
          {photos.map((p, i) => (
            <ListItem key={p.src}>
              <StyledThumb
                onClick={() => setSelected(i)}
                aria-current={i === selected ? 'true' : undefined}
                aria-label={t('photos.show', { n: i + 1, count: photos.length })}
              >
                <Box component='img' src={p.src} alt='' loading='lazy' decoding='async' />
              </StyledThumb>
            </ListItem>
          ))}
        </StyledThumbs>
      )}

      {/* Printing: all photos one below the other, as smaller copies so the PDF stays small */}
      <StyledPrintPhotos>
        {photos.map((p) => (
          <Box component='img' key={p.src} src={p.printSrc ?? p.src} alt={p.alt} />
        ))}
      </StyledPrintPhotos>

      <PhotoViewer
        photos={photos}
        index={viewerIndex}
        onIndexChange={(i) => {
          setViewerIndex(i);
          setSelected(i);
        }}
        onClose={() => setViewerIndex(null)}
      />
    </StyledGallery>
  );
};

export default PhotoGallery;
