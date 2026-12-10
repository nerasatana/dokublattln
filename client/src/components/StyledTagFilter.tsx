import { ChevronDown } from 'lucide-react';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

export const StyledTagFilter = styled('div')(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(1),
  justifyItems: 'start',
}));

export const StyledTagToggle = styled(Button)(({ theme }) => ({
  color: theme.palette.text.secondary,
  '&:hover': { color: theme.palette.primary.main },
}));

export const StyledTagTotal = styled('span')(({ theme }) => ({
  marginLeft: theme.spacing(0.75),
  fontWeight: 400,
}));

export const StyledChevron = styled(ChevronDown, { shouldForwardProp: (prop) => prop !== 'open' })<{ open: boolean }>(
  ({ theme, open }) => ({
    transition: theme.transitions.create('transform', { duration: theme.transitions.duration.shortest }),
    transform: open ? 'rotate(180deg)' : 'none',
  }),
);

export const StyledTagPanel = styled(Paper)({
  width: '100%',
  overflow: 'hidden',
});

export const StyledTagPanelBar = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1, 2),
  padding: theme.spacing(1.5, 2),
  borderBottom: `1px solid ${theme.palette.divider}`,
  background: theme.palette.action.hover,
}));

export const StyledTagSearch = styled(TextField)({
  flex: '1 1 240px',
  maxWidth: 360,
});

export const StyledTagEmpty = styled(Typography)(({ theme }) => ({
  margin: 0,
  padding: theme.spacing(2),
  color: theme.palette.text.secondary,
}));

export const StyledTagGroup = styled(Accordion)(({ theme }) => ({
  background: 'none',
  '&::before': { display: 'none' },
  '& + &': { borderTop: `1px solid ${theme.palette.divider}` },
  '&.Mui-expanded, &.Mui-disabled': { background: theme.palette.action.hover },
  '& .MuiAccordionSummary-root': { padding: theme.spacing(1.25, 2), minHeight: 0 },
  '& .MuiAccordionSummary-root:hover:not(.Mui-disabled)': { background: theme.palette.action.hover },
  '& .MuiAccordionSummary-root.Mui-disabled': { opacity: 1 },
  '& .MuiAccordionSummary-content': { margin: 0, alignItems: 'center', gap: theme.spacing(1.5), minWidth: 0 },
}));

export const StyledTagGroupText = styled('span')(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(0.25, 1.5),
  minWidth: 0,
  fontWeight: 600,
  [theme.breakpoints.down('sm')]: { flexDirection: 'column', alignItems: 'flex-start' },
}));

export const StyledTagGroupMeta = styled('span')(({ theme }) => ({
  ...theme.typography.body2,
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  color: theme.palette.text.secondary,
  whiteSpace: 'nowrap',
}));

export const StyledTagGroupDetails = styled(AccordionDetails)(({ theme }) => ({
  padding: theme.spacing(0.75, 2, 2, 'calc(2.1rem + 28px)'),
}));

export const StyledActiveTags = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

export const StyledActiveTagsLabel = styled('span')(({ theme }) => ({
  ...theme.typography.body2,
  fontWeight: 600,
  color: theme.palette.text.secondary,
}));
