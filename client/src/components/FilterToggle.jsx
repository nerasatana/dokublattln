import { ChevronDown } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';

/**
 * Small text button that opens a filter panel below the search ("Nach Tags filtern", "Nach Datum filtern"):
 * icon, text, optional count in brackets and a chevron that turns when open.
 */
export default function FilterToggle({ Icon, label, count, isOpen, panelId, onClick }) {
  return (
    <Button
      variant="text"
      aria-expanded={isOpen}
      aria-controls={panelId}
      onClick={onClick}
      startIcon={<Icon aria-hidden="true" size={16} />}
      endIcon={<ChevronDown aria-hidden="true" size={16} className={isOpen ? 'chevron open' : 'chevron'} />}
      sx={{
        minWidth: 0,
        px: '0.1rem',
        py: '0.3rem',
        borderRadius: '4px',
        fontSize: '0.92rem',
        lineHeight: 1.55,
        color: 'var(--text-muted)',
        '&:hover': { color: 'var(--primary-text)', background: 'none' },
        '& .MuiButton-startIcon': { mr: '0.4rem' },
        '& .MuiButton-endIcon': { ml: '0.4rem', mr: 0 },
      }}
    >
      {label}
      {count != null && (
        <Box component="span" sx={{ fontWeight: 400, ml: '0.4rem' }}>
          ({count})
        </Box>
      )}
    </Button>
  );
}
