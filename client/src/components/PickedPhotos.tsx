import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import Box from '@mui/material/Box';
import IconAction from './IconAction.tsx';
import {
  StyledPhotoGrid,
  StyledPhotoTile,
  StyledPhotoTileActions,
  StyledPhotoTileBadge,
  StyledPhotoTileFrame,
  StyledPhotoTileName,
} from './shared/StyledPhotoTiles.tsx';

/** A photo chosen in the browser; src is an object URL for the preview. */
export interface PickedPhoto {
  key: number;
  file: File;
  src: string;
}

interface PickedPhotosProps {
  picked: PickedPhoto[];
  onRemove: (key: number) => void;
  disabled?: boolean;
}

/** Photos chosen for a new entry, before they are uploaded. The first one becomes the cover. */
const PickedPhotos = ({ picked, onRemove, disabled }: PickedPhotosProps) => {
  const { t } = useTranslation();
  if (picked.length === 0) return null;
  return (
    <StyledPhotoGrid aria-label={t('photos.picked')}>
      {picked.map((p, i) => (
        <StyledPhotoTile key={p.key}>
          <StyledPhotoTileFrame>
            <Box component='img' src={p.src} alt={t('photos.pickedAlt', { n: i + 1, name: p.file.name })} />
            {i === 0 && <StyledPhotoTileBadge>{t('photos.cover')}</StyledPhotoTileBadge>}
          </StyledPhotoTileFrame>
          <StyledPhotoTileActions>
            <StyledPhotoTileName>{p.file.name}</StyledPhotoTileName>
            <IconAction
              tone='danger'
              label={t('common.removeNamed', { name: p.file.name })}
              title={t('common.remove')}
              onClick={() => onRemove(p.key)}
              disabled={disabled}
            >
              <X aria-hidden='true' size={16} />
            </IconAction>
          </StyledPhotoTileActions>
        </StyledPhotoTile>
      ))}
    </StyledPhotoGrid>
  );
};

export default PickedPhotos;
