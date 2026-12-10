import List from '@mui/material/List';
import Paper from '@mui/material/Paper';
import { styled } from '@mui/material/styles';
import { StyledPanel } from '../components/shared/StyledPanel.tsx';

export const StyledExportStats = styled('div')(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 13rem), 1fr))',
  gap: theme.spacing(2),
  marginBottom: theme.spacing(2.5),
}));

export const StyledExportFeatures = styled(List)(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(1.5),
  margin: 0,
  padding: 0,
  listStyle: 'none',
  '& li': { display: 'flex', alignItems: 'flex-start', gap: theme.spacing(1.25), padding: 0 },
  '& svg': { flex: 'none', marginTop: 3, color: theme.palette.primary.main },
}));

export const StyledExportResult = styled(StyledPanel)(({ theme }) => ({
  textAlign: 'center',
  '& h2:focus': { outline: 'none' },
  '& .MuiStack-root': { justifyContent: 'center' },
  '& > svg': { display: 'block', margin: theme.spacing(0.5, 'auto', 1.5), color: theme.palette.success.main },
})) as typeof Paper;
