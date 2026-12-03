import { useState } from 'react';
import { Maximize2 } from 'lucide-react';
import PhotoViewer from './PhotoViewer.jsx';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';

export default function PhotoGallery({ photos }) {
  const [selected, setSelected] = useState(0);
  const [viewerIndex, setViewerIndex] = useState(null);
  const current = photos[selected] ?? photos[0];
  if (!current) return null;
  const multiple = photos.length > 1;

  return (
    <Box className={multiple ? 'gallery gallery-multiple' : 'gallery'}>
      <button type="button" className="photo-button" onClick={() => setViewerIndex(selected)}>
        <img src={current.src} alt={current.alt} />
        <span className="photo-button-hint">
          <Maximize2 aria-hidden="true" size={14} />
          <span className="photo-button-hint-text">
            {multiple ? `Foto ${selected + 1} von ${photos.length} vergrößern` : 'Foto vergrößern'}
          </span>
        </span>
      </button>

      {multiple && (
        <List className="thumbs" aria-label="Alle Fotos">
          {photos.map((p, i) => (
            <ListItem key={p.src}>
              <button
                type="button"
                className="thumb"
                onClick={() => setSelected(i)}
                aria-current={i === selected ? 'true' : undefined}
                aria-label={`Foto ${i + 1} von ${photos.length} anzeigen`}
              >
                <img src={p.src} alt="" loading="lazy" decoding="async" />
              </button>
            </ListItem>
          ))}
        </List>
      )}

      {/* Printing: all photos one below the other, as smaller copies so the PDF stays small */}
      <Box className="print-only print-photos">
        {photos.map((p) => (
          <img key={p.src} src={p.printSrc ?? p.src} alt={p.alt} />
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
}
