import Stack from '@mui/material/Stack';
import { styled } from '@mui/material/styles';

const StyledMarkdownToolbar = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(1),
  [theme.breakpoints.down('sm')]: { '& .MuiToggleButton-root svg': { display: 'none' } },
}));

export default StyledMarkdownToolbar;
