import { Trans, useTranslation } from 'react-i18next';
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

// Rows of the cheat sheet, texts in markdownHelp.<row>.write / .result
const ROWS = ['emphasis', 'heading', 'list', 'table', 'link'] as const;

const MarkdownHelp = () => {
  const { t } = useTranslation();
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
        id='md-help-summary'
        aria-controls='md-help-content'
        expandIcon={<ChevronDown aria-hidden='true' size={18} />}
        sx={{ '& .MuiAccordionSummary-content': { alignItems: 'center', gap: '0.6rem' } }}
      >
        <Box component='span' aria-hidden='true' sx={{ display: 'flex', color: 'info.main' }}>
          <Info size={18} />
        </Box>
        <Box component='span' id={MARKDOWN_HINT_ID}>
          <Trans i18nKey='markdownHelp.summary' components={{ strong: <strong /> }} />
        </Box>
      </AccordionSummary>
      <AccordionDetails className='md-help' sx={{ pt: 0 }}>
        <Typography>{t('markdownHelp.intro')}</Typography>
        <Table size='small'>
          <TableHead>
            <TableRow>
              <TableCell scope='col'>{t('markdownHelp.youWrite')}</TableCell>
              <TableCell scope='col'>{t('markdownHelp.result')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ROWS.map((row) => (
              <TableRow key={row}>
                <TableCell>
                  <Trans i18nKey={`markdownHelp.${row}.write`} components={{ code: <code /> }} />
                </TableCell>
                <TableCell>
                  <Trans i18nKey={`markdownHelp.${row}.result`} components={{ strong: <strong />, em: <em /> }} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Typography>{t('markdownHelp.lineBreaks')}</Typography>
      </AccordionDetails>
    </Accordion>
  );
};

export default MarkdownHelp;
