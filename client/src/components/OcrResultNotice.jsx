import { ChevronDown, ImagePlus, ScanText } from 'lucide-react';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Typography from '@mui/material/Typography';

/** What happened to the uploaded photos: taken over, text recognised, or not readable. */
export default function OcrResultNotice({ result }) {
  const several = result.total > 1;
  if (result.noOcr) {
    return (
      <Alert severity="info" role="status" icon={<ImagePlus size={18} />} sx={{ mb: '1rem' }}>
        {several ? `${result.total} Fotos übernommen.` : 'Foto übernommen.'} Titel und Stichworte bitte selbst
        eintragen.
      </Alert>
    );
  }
  if (result.readableCount > 0) {
    return (
      <Alert severity="info" role="status" icon={<ScanText size={18} />} sx={{ mb: '1rem' }}>
        {result.readableCount < result.total
          ? `Text auf ${result.readableCount} von ${result.total} Fotos erkannt (${result.seconds} s). Bitte prüfen und die Inhalte der übrigen Fotos selbst ergänzen.`
          : `Text erkannt in ${result.seconds} s. Bitte prüfen und bei Bedarf korrigieren.`}
      </Alert>
    );
  }
  return <HandwritingNotice rawText={result.rawText} several={several} />;
}

function HandwritingNotice({ rawText, several }) {
  return (
    <Alert severity="warning" role="status" sx={{ mb: '1rem', fontWeight: 'normal' }}>
      <AlertTitle>
        {several ? 'Der Text auf diesen Fotos' : 'Der Text auf diesem Foto'} konnte nicht erkannt werden.
      </AlertTitle>
      <Typography sx={{ m: 0 }}>
        Handgeschriebener Text wird nicht erkannt – auch unscharfe oder schräge Fotos können die Ursache sein. Bitte
        trag Titel, Stichworte und die wichtigsten Inhalte selbst ein, damit der Eintrag über die Suche gefunden wird.
      </Typography>
      {rawText && (
        <Accordion
          disableGutters
          elevation={0}
          slotProps={{ region: { id: 'raw-text-content', 'aria-labelledby': 'raw-text-summary' } }}
          sx={{ mt: '0.5rem', background: 'none', '&::before': { display: 'none' } }}
        >
          <AccordionSummary
            id="raw-text-summary"
            aria-controls="raw-text-content"
            expandIcon={<ChevronDown aria-hidden="true" size={18} />}
            sx={{
              p: 0,
              minHeight: 0,
              fontWeight: 600,
              color: 'var(--primary-text)',
              '& .MuiAccordionSummary-content': { m: 0 },
            }}
          >
            Unsicheres Ergebnis trotzdem ansehen
          </AccordionSummary>
          <AccordionDetails sx={{ p: 0 }}>
            <pre className="raw-text">{rawText}</pre>
          </AccordionDetails>
        </Accordion>
      )}
    </Alert>
  );
}
