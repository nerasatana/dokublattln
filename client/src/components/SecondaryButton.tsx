import Button, { type ButtonProps } from '@mui/material/Button';
import type { AnchorHTMLAttributes, ElementType } from 'react';

// component: e.g. a router Link; with href the button is a link, so link attributes are allowed too
type Props<C extends ElementType> = ButtonProps<C, { component?: C }> &
  Pick<AnchorHTMLAttributes<HTMLAnchorElement>, 'target' | 'rel' | 'download'>;

export default function SecondaryButton<C extends ElementType = 'button'>(props: Props<C>) {
  return <Button variant="outlined" color="inherit" {...props} />;
}
