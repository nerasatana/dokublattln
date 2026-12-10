import { Trans, useTranslation } from 'react-i18next';
import { ChevronDown, Info } from 'lucide-react';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import StyledMarkdownHelp from './StyledMarkdownHelp.tsx';

export const MARKDOWN_HINT_ID = 'md-info';

// Rows of the cheat sheet, texts in markdownHelp.<row>.write / .result
const ROWS = ['emphasis', 'heading', 'list', 'table', 'link'] as const;

const MarkdownHelp = () => {
  const { t } = useTranslation();
  return (
    <StyledMarkdownHelp
      disableGutters
      elevation={0}
      slotProps={{ region: { id: 'md-help-content', 'aria-labelledby': 'md-help-summary' } }}
    >
      <AccordionSummary
        id='md-help-summary'
        aria-controls='md-help-content'
        expandIcon={<ChevronDown aria-hidden='true' size={18} />}
      >
        <Info aria-hidden='true' size={18} />
        <Box component='span' id={MARKDOWN_HINT_ID}>
          <Trans i18nKey='markdownHelp.summary' components={{ strong: <Box component='strong' /> }} />
        </Box>
      </AccordionSummary>
      <AccordionDetails>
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
                  <Trans i18nKey={`markdownHelp.${row}.write`} components={{ code: <Box component='code' /> }} />
                </TableCell>
                <TableCell>
                  <Trans
                    i18nKey={`markdownHelp.${row}.result`}
                    components={{ strong: <Box component='strong' />, em: <Box component='em' /> }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Typography>{t('markdownHelp.lineBreaks')}</Typography>
      </AccordionDetails>
    </StyledMarkdownHelp>
  );
};

export default MarkdownHelp;
