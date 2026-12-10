import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

export const StyledHitSpacer = styled('div')({
  height: '4rem',
  '@media print': { display: 'none' },
});

export const StyledHitBar = styled(Paper)(({ theme }) => ({
  position: 'fixed',
  bottom: theme.spacing(2),
  left: '50%',
  transform: 'translateX(-50%)',
  zIndex: theme.zIndex.speedDial,
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  maxWidth: 'calc(100vw - 2rem)',
  padding: theme.spacing(0.5, 0.5, 0.5, 2),
  borderRadius: 'var(--radius-pill)',
  '& > svg': { flex: 'none', color: theme.palette.text.secondary },
  '@media print': { display: 'none' },
})) as typeof Paper;

export const StyledHitCount = styled(Typography)(({ theme }) => ({
  padding: theme.spacing(0, 0.75),
  fontWeight: 600,
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
})) as typeof Typography;
