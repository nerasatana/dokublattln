import { Eye, PencilLine, Table } from 'lucide-react';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import SecondaryButton from './SecondaryButton.jsx';

/** Tools for a Markdown text field: insert a table, switch between writing and the formatted preview. */
export default function MarkdownToolbar({ preview, onPreviewChange, onInsertTable, disabled = false }) {
  return (
    <Stack direction="row" className="md-toolbar" role="group" aria-label="Textfeld">
      <SecondaryButton
        size="small"
        startIcon={<Table aria-hidden="true" size={16} />}
        onClick={onInsertTable}
        disabled={disabled}
      >
        Tabelle einfügen
      </SecondaryButton>
      <ToggleButtonGroup
        size="small"
        color="primary"
        exclusive
        value={preview ? 'preview' : 'write'}
        onChange={(_, value) => value && onPreviewChange(value === 'preview')}
        aria-label="Ansicht des Textfelds"
      >
        <ToggleButton value="write">
          <PencilLine aria-hidden="true" size={16} />
          Schreiben
        </ToggleButton>
        <ToggleButton value="preview">
          <Eye aria-hidden="true" size={16} />
          Vorschau
        </ToggleButton>
      </ToggleButtonGroup>
    </Stack>
  );
}
