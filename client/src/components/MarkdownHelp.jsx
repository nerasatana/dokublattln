import { ChevronDown, Info } from 'lucide-react';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

export const MARKDOWN_HINT_ID = 'md-info';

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
        '&::before': { display: 'none' },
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
        <Box component="span" id={MARKDOWN_HINT_ID}>
          <strong>Markdown möglich:</strong> fett, Listen, Tabellen und mehr – Kurzanleitung anzeigen
        </Box>
      </AccordionSummary>
      <AccordionDetails className="md-help" sx={{ pt: 0 }}>
        <Typography>Hier kannst du mit Markdown schreiben. „Vorschau“ oben rechts zeigt das Ergebnis.</Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell scope="col">Du schreibst</TableCell>
              <TableCell scope="col">Ergebnis</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableCell>
                <code>**fett**</code>, <code>*kursiv*</code>
              </TableCell>
              <TableCell>
                <strong>fett</strong>, <em>kursiv</em>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell>
                <code>## Überschrift</code>
              </TableCell>
              <TableCell>Zwischenüberschrift</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>
                <code>- Punkt</code> oder <code>1. Punkt</code>
              </TableCell>
              <TableCell>Aufzählung bzw. nummerierte Liste</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>
                <code>| A | B |</code>, darunter <code>| --- | --- |</code>
              </TableCell>
              <TableCell>Tabelle (Knopf „Tabelle einfügen“)</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>
                <code>[Text](https://…)</code>
              </TableCell>
              <TableCell>Link</TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <Typography>Zeilenumbrüche bleiben wie geschrieben erhalten.</Typography>
      </AccordionDetails>
    </Accordion>
  );
}
