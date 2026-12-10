import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight, FilePlus, ImagePlus, ScanText } from 'lucide-react';
import CardActionArea from '@mui/material/CardActionArea';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import { usePageTitle } from '../helpers.ts';
import StyledSubtitle from '../components/shared/StyledSubtitle.tsx';
import StyledToneIcon from '../components/shared/StyledToneIcon.tsx';
import { StyledOption, StyledOptions, StyledOptionText } from './StyledNewChoice.tsx';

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
      <StyledSubtitle>{t('newChoice.question')}</StyledSubtitle>

      <StyledOptions>
        {OPTIONS.map(({ filePath, key, Icon, tone }) => (
          <ListItem key={filePath} disablePadding>
            <StyledOption variant='outlined'>
              <CardActionArea component={Link} to={filePath}>
                <StyledToneIcon size={3.4} className={tone} aria-hidden='true'>
                  <Icon size={26} />
                </StyledToneIcon>
                <StyledOptionText>
                  <Typography variant='h6' component='span'>
                    {t(`newChoice.${key}.title`)}
                  </Typography>
                  <Typography component='span' color='text.secondary'>
                    {t(`newChoice.${key}.text`)}
                  </Typography>
                </StyledOptionText>
                <ChevronRight aria-hidden='true' size={22} />
              </CardActionArea>
            </StyledOption>
          </ListItem>
        ))}
      </StyledOptions>
    </section>
  );
};

export default NewChoice;
