import { useTranslation } from 'react-i18next';
import { ChevronDown, ImagePlus, ScanText } from 'lucide-react';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import AlertTitle from '@mui/material/AlertTitle';
import Typography from '@mui/material/Typography';
import { StyledOcrNotice, StyledRawText, StyledRawTextAccordion } from './StyledOcrResultNotice.tsx';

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
      <StyledOcrNotice severity='info' role='status' icon={<ImagePlus size={18} />}>
        {t('ocr.takenOver', { count: result.total })}
      </StyledOcrNotice>
    );
  }
  if (result.readableCount > 0) {
    return (
      <StyledOcrNotice severity='info' role='status' icon={<ScanText size={18} />}>
        {result.readableCount < result.total
          ? t('ocr.partlyRecognised', { readable: result.readableCount, total: result.total, seconds: result.seconds })
          : t('ocr.recognised', { seconds: result.seconds })}
      </StyledOcrNotice>
    );
  }
  return <HandwritingNotice rawText={result.rawText} several={several} />;
};

export default OcrResultNotice;

const HandwritingNotice = ({ rawText, several }: { rawText: string; several: boolean }) => {
  const { t } = useTranslation();
  return (
    <StyledOcrNotice severity='warning' role='status'>
      <AlertTitle>{several ? t('ocr.notRecognisedMany') : t('ocr.notRecognisedOne')}</AlertTitle>
      <Typography>{t('ocr.handwriting')}</Typography>
      {rawText && (
        <StyledRawTextAccordion
          disableGutters
          elevation={0}
          slotProps={{ region: { id: 'raw-text-content', 'aria-labelledby': 'raw-text-summary' } }}
        >
          <AccordionSummary
            id='raw-text-summary'
            aria-controls='raw-text-content'
            expandIcon={<ChevronDown aria-hidden='true' size={18} />}
          >
            {t('ocr.showUncertain')}
          </AccordionSummary>
          <AccordionDetails>
            <StyledRawText>{rawText}</StyledRawText>
          </AccordionDetails>
        </StyledRawTextAccordion>
      )}
    </StyledOcrNotice>
  );
};
