import { useTranslation } from 'react-i18next';
import { Eye, PencilLine, Table } from 'lucide-react';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Button from '@mui/material/Button';
import StyledMarkdownToolbar from './StyledMarkdownToolbar.tsx';

interface MarkdownToolbarProps {
  preview: boolean;
  onPreviewChange: (preview: boolean) => void;
  onInsertTable: () => void;
  disabled?: boolean;
}

const MarkdownToolbar = ({ preview, onPreviewChange, onInsertTable, disabled = false }: MarkdownToolbarProps) => {
  const { t } = useTranslation();
  return (
    <StyledMarkdownToolbar role='group' aria-label={t('toolbar.label')}>
      <Button
        variant='outlined'
        color='inherit'
        size='small'
        startIcon={<Table aria-hidden='true' size={16} />}
        onClick={onInsertTable}
        disabled={disabled}
      >
        {t('toolbar.insertTable')}
      </Button>
      <ToggleButtonGroup
        size='small'
        color='primary'
        exclusive
        value={preview ? 'preview' : 'write'}
        onChange={(_, value) => value && onPreviewChange(value === 'preview')}
        aria-label={t('toolbar.view')}
      >
        <ToggleButton value='write'>
          <PencilLine aria-hidden='true' size={16} />
          {t('toolbar.write')}
        </ToggleButton>
        <ToggleButton value='preview'>
          <Eye aria-hidden='true' size={16} />
          {t('toolbar.preview')}
        </ToggleButton>
      </ToggleButtonGroup>
    </StyledMarkdownToolbar>
  );
};

export default MarkdownToolbar;
