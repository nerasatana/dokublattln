import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Maximize2 } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import PhotoViewer, { type GalleryPhoto } from './PhotoViewer.tsx';

const PhotoGallery = ({ photos }: { photos: GalleryPhoto[] }) => {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(0);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const current = photos[selected] ?? photos[0];
  if (!current) return null;
  const multiple = photos.length > 1;

  return (
    <Box className={multiple ? 'gallery gallery-multiple' : 'gallery'}>
      <Button variant='plain' className='photo-button' onClick={() => setViewerIndex(selected)}>
        <Box component='img' src={current.src} alt={current.alt} />
        <Box component='span' className='photo-button-hint'>
          <Maximize2 aria-hidden='true' size={14} />
          <Box component='span' className='sr-only'>
            {multiple ? t('photos.enlargeNumbered', { n: selected + 1, count: photos.length }) : t('photos.enlarge')}
          </Box>
        </Box>
      </Button>

      {multiple && (
        <List className='thumbs' aria-label={t('photos.all')}>
          {photos.map((p, i) => (
            <ListItem key={p.src}>
              <Button
                variant='plain'
                className='thumb'
                onClick={() => setSelected(i)}
                aria-current={i === selected ? 'true' : undefined}
                aria-label={t('photos.show', { n: i + 1, count: photos.length })}
              >
                <Box component='img' src={p.src} alt='' loading='lazy' decoding='async' />
              </Button>
            </ListItem>
          ))}
        </List>
      )}

      {/* Printing: all photos one below the other, as smaller copies so the PDF stays small */}
      <Box className='print-only print-photos'>
        {photos.map((p) => (
          <Box component='img' key={p.src} src={p.printSrc ?? p.src} alt={p.alt} />
        ))}
      </Box>

      <PhotoViewer
        photos={photos}
        index={viewerIndex}
        onIndexChange={(i) => {
          setViewerIndex(i);
          setSelected(i);
        }}
        onClose={() => setViewerIndex(null)}
      />
    </Box>
  );
};

export default PhotoGallery;
