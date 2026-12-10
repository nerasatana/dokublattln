import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import IconAction from './IconAction.tsx';

/** Photos chosen for a new entry, before they are uploaded. The first one becomes the cover. */
export default function PickedPhotos({ picked, onRemove, disabled }) {
  const { t } = useTranslation();
  if (picked.length === 0) return null;
  return (
    <List className="photo-grid" aria-label={t('photos.picked')}>
      {picked.map((p, i) => (
        <ListItem key={p.key} className="photo-tile">
          <Box component="span" className="photo-tile-image">
            <Box component="img" src={p.src} alt={t('photos.pickedAlt', { n: i + 1, name: p.file.name })} />
            {i === 0 && (
              <Box component="span" className="photo-tile-badge">
                {t('photos.cover')}
              </Box>
            )}
          </Box>
          <Stack direction="row" className="photo-tile-actions">
            <Box component="span" className="photo-tile-name">
              {p.file.name}
            </Box>
            <IconAction
              tone="danger"
              label={t('common.removeNamed', { name: p.file.name })}
              title={t('common.remove')}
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
