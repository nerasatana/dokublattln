import { useTranslation } from 'react-i18next';
import { ChevronDown, ImagePlus, ScanText } from 'lucide-react';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Typography from '@mui/material/Typography';

/** Summary of the photos analysed for a new entry. */
export interface OcrResult {
  total: number;
  noOcr: boolean;
  readableCount: number;
  /** Formatted with one decimal */
  seconds: string;
  text: string;
  rawText: string;
  suggestedTitle: string;
}

/** What happened to the uploaded photos: taken over, text recognised, or not readable. */
const OcrResultNotice = ({ result }: { result: OcrResult }) => {
  const { t } = useTranslation();
  const several = result.total > 1;
  if (result.noOcr) {
    return (
      <Alert severity='info' role='status' icon={<ImagePlus size={18} />} sx={{ mb: '1rem' }}>
        {t('ocr.takenOver', { count: result.total })}
      </Alert>
    );
  }
  if (result.readableCount > 0) {
    return (
      <Alert severity='info' role='status' icon={<ScanText size={18} />} sx={{ mb: '1rem' }}>
        {result.readableCount < result.total
          ? t('ocr.partlyRecognised', { readable: result.readableCount, total: result.total, seconds: result.seconds })
          : t('ocr.recognised', { seconds: result.seconds })}
      </Alert>
    );
  }
  return <HandwritingNotice rawText={result.rawText} several={several} />;
};

export default OcrResultNotice;

const HandwritingNotice = ({ rawText, several }: { rawText: string; several: boolean }) => {
  const { t } = useTranslation();
  return (
    <Alert severity='warning' role='status' sx={{ mb: '1rem', fontWeight: 'normal' }}>
      <AlertTitle>{several ? t('ocr.notRecognisedMany') : t('ocr.notRecognisedOne')}</AlertTitle>
      <Typography sx={{ m: 0 }}>{t('ocr.handwriting')}</Typography>
      {rawText && (
        <Accordion
          disableGutters
          elevation={0}
          slotProps={{ region: { id: 'raw-text-content', 'aria-labelledby': 'raw-text-summary' } }}
          sx={{ mt: '0.5rem', background: 'none', '&::before': { display: 'none' } }}
        >
          <AccordionSummary
            id='raw-text-summary'
            aria-controls='raw-text-content'
            expandIcon={<ChevronDown aria-hidden='true' size={18} />}
            sx={{
              p: 0,
              minHeight: 0,
              fontWeight: 600,
              color: 'var(--primary-text)',
              '& .MuiAccordionSummary-content': { m: 0 },
            }}
          >
            {t('ocr.showUncertain')}
          </AccordionSummary>
          <AccordionDetails sx={{ p: 0 }}>
            <pre className='raw-text'>{rawText}</pre>
          </AccordionDetails>
        </Accordion>
      )}
    </Alert>
  );
};
