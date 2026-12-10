import Stack from '@mui/material/Stack';
import { styled } from '@mui/material/styles';

export const StyledListHead = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(0.5, 2),
  margin: theme.spacing(4.5, 0, 2),
  scrollMarginTop: theme.spacing(2),
  '& h2': { margin: 0 },
}));

export const StyledListHeadText = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'baseline',
  gap: theme.spacing(0.5, 2),
}));

export const StyledListRange = styled('span')(({ theme }) => ({
  ...theme.typography.body2,
  color: theme.palette.text.secondary,
  fontVariantNumeric: 'tabular-nums',
}));

export const StyledListControls = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(1),
}));
