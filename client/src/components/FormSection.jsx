import { useId } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import HelpText from './HelpText.jsx';

export default function FormSection({ Icon, title, titleId, hint, hintId, actions, children }) {
  const ownId = useId();
  const headingId = titleId ?? ownId;

  return (
    <Box
      component="section"
      aria-labelledby={headingId}
      sx={{
        display: 'grid',
        gap: '1.1rem',
        p: { xs: '1rem', sm: '1.25rem' },
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        background: 'var(--bg)',
      }}
    >
      <Box>
        <Stack
          direction="row"
          sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}
        >
          <Stack direction="row" sx={{ alignItems: 'center', gap: '0.6rem' }}>
            <Box
              aria-hidden="true"
              sx={{
                display: 'grid',
                placeItems: 'center',
                width: '2rem',
                height: '2rem',
                flex: 'none',
                borderRadius: '50%',
                background: 'var(--primary-soft)',
                color: 'var(--primary-text)',
              }}
            >
              <Icon size={17} />
            </Box>
            <Typography variant="h2" id={headingId} sx={{ m: 0 }}>
              {title}
            </Typography>
          </Stack>
          {actions}
        </Stack>
        {hint && <HelpText id={hintId}>{hint}</HelpText>}
      </Box>
      {children}
    </Box>
  );
}
