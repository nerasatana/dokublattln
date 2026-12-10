import Accordion from '@mui/material/Accordion';
import Alert from '@mui/material/Alert';
import { styled } from '@mui/material/styles';

export const StyledOcrNotice = styled(Alert)(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

export const StyledRawTextAccordion = styled(Accordion)(({ theme }) => ({
  marginTop: theme.spacing(1),
  background: 'none',
  '&::before': { display: 'none' },
  '& .MuiAccordionSummary-root': { padding: 0, minHeight: 0, fontWeight: 600, color: theme.palette.primary.main },
  '& .MuiAccordionSummary-content': { margin: 0 },
  '& .MuiAccordionDetails-root': { padding: 0 },
}));

export const StyledRawText = styled('pre')(({ theme }) => ({
  ...theme.typography.body2,
  maxHeight: '12rem',
  margin: theme.spacing(1, 0, 0),
  overflow: 'auto',
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
  color: theme.palette.text.secondary,
}));
