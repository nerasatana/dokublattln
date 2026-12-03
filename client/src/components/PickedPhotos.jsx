import { X } from 'lucide-react';
import IconAction from './IconAction.jsx';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';

/** Photos chosen for a new entry, before they are uploaded. The first one becomes the cover. */
export default function PickedPhotos({ picked, onRemove, disabled }) {
  if (picked.length === 0) return null;
  return (
    <List className="photo-grid" aria-label="Ausgewählte Fotos">
      {picked.map((p, i) => (
        <ListItem key={p.key} className="photo-tile">
          <span className="photo-tile-image">
            <img src={p.src} alt={`Foto ${i + 1}: ${p.file.name}`} />
            {i === 0 && <span className="photo-tile-badge">Titelbild</span>}
          </span>
          <Stack direction="row" className="photo-tile-actions">
            <span className="photo-tile-name">{p.file.name}</span>
            <IconAction
              tone="danger"
              label={`„${p.file.name}“ entfernen`}
              title="Entfernen"
              onClick={() => onRemove(p.key)}
              disabled={disabled}
            >
              <X aria-hidden="true" size={16} />
            </IconAction>
          </Stack>
        </ListItem>
      ))}
    </List>
  );
}
