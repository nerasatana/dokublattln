import Accordion from '@mui/material/Accordion';
import { alpha, styled } from '@mui/material/styles';

const StyledMarkdownHelp = styled(Accordion)(({ theme }) => ({
  border: `1px solid ${alpha(theme.palette.info.main, 0.35)}`,
  borderRadius: theme.shape.borderRadius,
  background: alpha(theme.palette.info.main, 0.07),
  '&::before': { display: 'none' },
  '& .MuiAccordionSummary-content': { alignItems: 'center', gap: theme.spacing(1) },
  '& .MuiAccordionSummary-content > svg': { color: theme.palette.info.main },
  '& .MuiAccordionDetails-root': { ...theme.typography.body2, paddingTop: 0, color: theme.palette.text.secondary },
  '& .MuiAccordionDetails-root p': { ...theme.typography.body2, margin: theme.spacing(1, 0, 0) },
  '& table': { width: 'auto', marginTop: theme.spacing(1) },
  '& th, & td': { color: 'inherit', paddingLeft: 0, verticalAlign: 'top', overflowWrap: 'anywhere' },
  '& th': { fontWeight: 700 },
}));

export default StyledMarkdownHelp;
