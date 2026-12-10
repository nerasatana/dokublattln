import { useTranslation } from 'react-i18next';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';

/** Tag for entries that would otherwise be left without any: pick one of `options` or type a new one. */
interface ReplacementTagFieldProps {
  options: string[];
  value: string;
  onChange: (text: string) => void;
  error?: string;
}

const ReplacementTagField = ({ options, value, onChange, error }: ReplacementTagFieldProps) => {
  const { t } = useTranslation();
  return (
    <Autocomplete
      freeSolo
      options={options}
      inputValue={value}
      onInputChange={(event, text) => onChange(text)}
      renderInput={(params) => (
        <TextField
          {...params}
          label={t('tags.replacement')}
          margin='normal'
          required
          error={Boolean(error)}
          helperText={error || t('tags.replacementHelp')}
        />
      )}
    />
  );
};

export default ReplacementTagField;
