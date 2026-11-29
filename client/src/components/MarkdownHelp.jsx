import { ChevronDown, Info } from 'lucide-react';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

/** Element id of the short hint – a text field can point to it with aria-describedby. */
export const MARKDOWN_HINT_ID = 'md-info';

/** Accordion with the Markdown hint (summary) and a cheat sheet (when opened). */
export default function MarkdownHelp() {
  return (
    <Accordion
      disableGutters
      elevation={0}
      slotProps={{ region: { id: 'md-help-content', 'aria-labelledby': 'md-help-summary' } }}
      sx={(theme) => ({
        border: '1px solid',
        borderColor: alpha(theme.palette.info.main, 0.35),
        borderRadius: 'var(--radius-small)',
        background: alpha(theme.palette.info.main, 0.07),
        '&::before': { display: 'none' }, // MUI's divider line between stacked accordions
      })}
    >
      <AccordionSummary
        id="md-help-summary"
        aria-controls="md-help-content"
        expandIcon={<ChevronDown aria-hidden="true" size={18} />}
        sx={{ '& .MuiAccordionSummary-content': { alignItems: 'center', gap: '0.6rem' } }}
      >
        <Box component="span" aria-hidden="true" sx={{ display: 'flex', color: 'info.main' }}>
          <Info size={18} />
        </Box>
        <span id={MARKDOWN_HINT_ID}>
          <strong>Markdown möglich:</strong> fett, Listen, Tabellen und mehr – Kurzanleitung anzeigen
        </span>
      </AccordionSummary>
      <AccordionDetails className="md-help" sx={{ pt: 0 }}>
        <Typography>Hier kannst du mit Markdown schreiben. „Vorschau“ oben rechts zeigt das Ergebnis.</Typography>
        <table>
          <thead>
            <tr>
              <th scope="col">Du schreibst</th>
              <th scope="col">Ergebnis</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>**fett**</code>, <code>*kursiv*</code>
              </td>
              <td>
                <strong>fett</strong>, <em>kursiv</em>
              </td>
            </tr>
            <tr>
              <td>
                <code>## Überschrift</code>
              </td>
              <td>Zwischenüberschrift</td>
            </tr>
            <tr>
              <td>
                <code>- Punkt</code> oder <code>1. Punkt</code>
              </td>
              <td>Aufzählung bzw. nummerierte Liste</td>
            </tr>
            <tr>
              <td>
                <code>| A | B |</code>, darunter <code>| --- | --- |</code>
              </td>
              <td>Tabelle (Knopf „Tabelle einfügen“)</td>
            </tr>
            <tr>
              <td>
                <code>[Text](https://…)</code>
              </td>
              <td>Link</td>
            </tr>
          </tbody>
        </table>
        <Typography>Zeilenumbrüche bleiben wie geschrieben erhalten.</Typography>
      </AccordionDetails>
    </Accordion>
  );
}
