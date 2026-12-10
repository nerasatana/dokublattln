import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight, FilePlus, ImagePlus, ScanText } from 'lucide-react';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import { usePageTitle } from '../helpers.ts';

const OPTIONS = [
  {
    filePath: '/new/photo',
    key: 'photo',
    Icon: ImagePlus,
    tone: 'tone-blue',
  },
  {
    filePath: '/new/no-photo',
    key: 'noPhoto',
    Icon: FilePlus,
    tone: 'tone-violet',
  },
  {
    filePath: '/new/ocr',
    key: 'ocr',
    Icon: ScanText,
    tone: 'tone-green',
  },
] as const;

const NewChoice = () => {
  const { t } = useTranslation();
  usePageTitle(t('nav.newEntry'));

  return (
    <section>
      <Typography variant='h1'>{t('nav.newEntry')}</Typography>
      <Typography className='subtitle'>{t('newChoice.question')}</Typography>

      <List className='options'>
        {OPTIONS.map(({ filePath, key, Icon, tone }) => (
          <ListItem key={filePath}>
            <Link to={filePath} className='option'>
              <Box component='span' className={`option-icon ${tone}`} aria-hidden='true'>
                <Icon size={26} />
              </Box>
              <Box component='span' className='option-text'>
                <Box component='span' className='option-title'>
                  {t(`newChoice.${key}.title`)}
                </Box>
                <Box component='span' className='option-description'>
                  {t(`newChoice.${key}.text`)}
                </Box>
              </Box>
              <ChevronRight className='option-arrow' aria-hidden='true' size={22} />
            </Link>
          </ListItem>
        ))}
      </List>
    </section>
  );
};

export default NewChoice;
