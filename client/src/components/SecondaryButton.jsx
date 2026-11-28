import Button from '@mui/material/Button';

/** Secondary action (e.g. "Abbrechen"): outlined in the text colour, styled in muiTheme.js. */
export default function SecondaryButton(props) {
  return <Button variant="outlined" color="inherit" {...props} />;
}
