import { Link } from 'react-router-dom';
import { ChevronRight, FilePlus, ImagePlus, ScanText } from 'lucide-react';
import { usePageTitle } from '../helpers.js';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';

const OPTIONS = [
  {
    filePath: '/new/photo',
    Icon: ImagePlus,
    tone: 'tone-blue',
    title: 'Fotos hochladen',
    text: 'Ein oder mehrere Fotos speichern, ohne Text auszulesen – z. B. von einem Gerät, einem Raum oder einem handschriftlichen Zettel. Titel und Stichworte trägst du selbst ein.',
  },
  {
    filePath: '/new/no-photo',
    Icon: FilePlus,
    tone: 'tone-violet',
    title: 'Ohne Foto fortfahren',
    text: 'Eintrag nur mit Text und optional PDF-Anhängen anlegen – z. B. für eine Anleitung, die als PDF vorliegt.',
  },
  {
    filePath: '/new/ocr',
    Icon: ScanText,
    tone: 'tone-green',
    title: 'Text aus Foto erkennen',
    text: 'Für Aushänge, Typenschilder und gedruckte Anleitungen: Der Text auf den Fotos wird automatisch erkannt und durchsuchbar – auch bei mehreren Seiten. Handschrift wird nicht erkannt.',
  },
];

export default function NewChoice() {
  usePageTitle('Neuer Eintrag');

  return (
    <section>
      <Typography variant="h1">Neuer Eintrag</Typography>
      <Typography className="subtitle">Wie möchtest du den Eintrag anlegen?</Typography>

      <List className="options">
        {OPTIONS.map(({ filePath, Icon, tone, title, text }) => (
          <ListItem key={filePath}>
            <Link to={filePath} className="option">
              <Box component="span" className={`option-icon ${tone}`} aria-hidden="true">
                <Icon size={26} />
              </Box>
              <Box component="span" className="option-text">
                <Box component="span" className="option-title">
                  {title}
                </Box>
                <Box component="span" className="option-description">
                  {text}
                </Box>
              </Box>
              <ChevronRight className="option-arrow" aria-hidden="true" size={22} />
            </Link>
          </ListItem>
        ))}
      </List>
    </section>
  );
}
