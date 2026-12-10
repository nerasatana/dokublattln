import { Link } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import MuiLink from '@mui/material/Link';
import { styled } from '@mui/material/styles';
import { visuallyHidden } from './components/shared/StyledVisuallyHidden.tsx';

export const StyledSkipLink = styled(MuiLink)(({ theme }) => ({
  position: 'absolute',
  left: -9999,
  '&:focus': {
    left: theme.spacing(2),
    top: theme.spacing(2),
    zIndex: theme.zIndex.tooltip,
    padding: theme.spacing(1, 2),
    background: theme.palette.background.paper,
    borderRadius: theme.shape.borderRadius,
  },
  '@media print': { display: 'none' },
}));

export const StyledHeader = styled(AppBar)({
  '@media print': { display: 'none' },
}) as typeof AppBar;

export const StyledBrand = styled(Link)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  marginRight: 'auto',
  ...theme.typography.h6,
  color: theme.palette.text.primary,
  textDecoration: 'none',
  whiteSpace: 'nowrap',
}));

export const StyledBrandText = styled('span')(({ theme }) => ({
  [theme.breakpoints.down('sm')]: visuallyHidden,
}));

export const StyledNav = styled('nav')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
}));

export const StyledNavLink = styled(Button)(({ theme }) => ({
  gap: theme.spacing(1),
  minWidth: 0,
  whiteSpace: 'nowrap',
  "&[aria-current='page']": {
    color: theme.palette.primary.main,
    background: theme.palette.action.selected,
  },
})) as typeof Button;

export const StyledNavText = styled('span', { shouldForwardProp: (prop) => prop !== 'hideBelow' })<{
  hideBelow: 'sm' | 'md';
}>(({ theme, hideBelow }) => ({
  [theme.breakpoints.down(hideBelow)]: visuallyHidden,
}));

export const StyledContent = styled(Container)(({ theme }) => ({
  paddingTop: theme.spacing(3),
  paddingBottom: theme.spacing(8),
  '@media print': { maxWidth: 'none', padding: 0 },
})) as typeof Container;
