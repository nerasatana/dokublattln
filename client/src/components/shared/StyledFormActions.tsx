import Stack from '@mui/material/Stack';
import { styled } from '@mui/material/styles';

const StyledFormActions = styled(Stack, {
  shouldForwardProp: (prop) => prop !== 'sticky' && prop !== 'centered',
})<{ sticky?: boolean; centered?: boolean }>(({ theme, sticky, centered }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  gap: theme.spacing(1),
  justifyContent: centered ? 'center' : 'flex-end',
  marginTop: theme.spacing(2),
  paddingTop: theme.spacing(2.5),
  borderTop: `1px solid ${theme.palette.divider}`,
  ...(sticky && {
    position: 'sticky',
    bottom: 0,
    zIndex: 5,
    margin: theme.spacing(2, -2.5, -2.5),
    padding: theme.spacing(2, 2.5),
    background: theme.palette.background.paper,
    borderRadius: `0 0 ${Number(theme.shape.borderRadius) * 2}px ${Number(theme.shape.borderRadius) * 2}px`,
    [theme.breakpoints.down('sm')]: {
      flexWrap: 'nowrap',
      padding: theme.spacing(1, 2),
      '& .MuiButton-root': { flex: '1 1 auto', minWidth: 0, whiteSpace: 'nowrap' },
      '& .MuiButton-startIcon': { display: 'none' },
    },
  }),
}));

export default StyledFormActions;
