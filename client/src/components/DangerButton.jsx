import Button from '@mui/material/Button';

/** Destructive action that is not the main one (e.g. "Löschen"): outlined in red, styled in muiTheme.js. */
export default function DangerButton(props) {
  return <Button variant="outlined" color="error" {...props} />;
}
