import { styled } from '@mui/material/styles';

const StyledUploadForm = styled('form')(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(2),
  maxWidth: '52rem',
}));

export default StyledUploadForm;
