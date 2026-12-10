import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Button from '@mui/material/Button';
import { MAX_LINKS, normalizeUrl } from '#shared/links.ts';
import HelpText, { LimitHint } from './HelpText.tsx';
import { LinkLabelField, UrlField } from './LinkInputs.tsx';
import IconAction from './IconAction.tsx';
import i18n from '../i18n.ts';
import type { Dispatch, SetStateAction, ChangeEvent } from 'react';
import type { Link } from '#shared/types.ts';

/** A link row in the form; key identifies it in React and in the error map. */
export interface LinkRow {
  key: string;
  url: string;
  label: string;
}

export type LinkErrors = Record<string, string>;

interface LinksFieldProps {
  links: LinkRow[];
  setLinks: Dispatch<SetStateAction<LinkRow[]>>;
  errors?: LinkErrors;
  onFix?: (key: string) => void;
  locked?: boolean;
  hideLegend?: boolean;
}

let nextKey = 0;
const withKey = (l: Partial<Link>): LinkRow => ({ key: `link-${nextKey++}`, url: l.url ?? '', label: l.label ?? '' });

export const linksForForm = (links: Link[] = []) => links.map(withKey);

const isEmpty = (l: LinkRow) => !l.url.trim() && !l.label.trim();

export const linksForServer = (rows: LinkRow[]): Link[] =>
  rows.filter((l) => !isEmpty(l)).map((l) => ({ url: l.url.trim(), label: l.label.trim() }));

export const linkErrors = (rows: LinkRow[]): LinkErrors => {
  const errors: LinkErrors = {};
  for (const l of rows) {
    if (isEmpty(l)) continue;
    if (!l.url.trim()) errors[l.key] = i18n.t('links.urlMissing');
    else if (!normalizeUrl(l.url)) errors[l.key] = i18n.t('links.urlInvalid');
  }
  return errors;
};

const PHONE = '@media (max-width: 560px)';

const LinksField = ({ links, setLinks, errors = {}, onFix, locked = false, hideLegend = false }: LinksFieldProps) => {
  const { t } = useTranslation();
  const update =
    (key: string, field: 'url' | 'label') => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setLinks((prev) => prev.map((l) => (l.key === key ? { ...l, [field]: value } : l)));
      if (errors[key]) onFix?.(key);
    };

  const add = () => {
    const row = withKey({});
    setLinks((prev) => [...prev, row]);
    requestAnimationFrame(() => document.getElementById(`${row.key}-url`)?.focus());
  };

  const remove = (key: string) => {
    setLinks((prev) => prev.filter((l) => l.key !== key));
    if (errors[key]) onFix?.(key);
  };

  return (
    <FormControl component='fieldset' className='attachments-field links-field'>
      <FormLabel component='legend' className={hideLegend ? 'sr-only' : undefined}>
        {t('links.label')}
      </FormLabel>
      <HelpText id='links-help'>{t('links.help')}</HelpText>

      {links.length > 0 && (
        <List className='links-field-list'>
          {links.map((l, i) => (
            <ListItem key={l.key} className='links-field-row'>
              <Box className='links-field-inputs'>
                <UrlField
                  id={`${l.key}-url`}
                  label={t('links.url')}
                  ariaLabel={t('links.urlNumbered', { n: i + 1 })}
                  value={l.url}
                  onChange={update(l.key, 'url')}
                  error={Boolean(errors[l.key])}
                  helperText={errors[l.key]}
                  disabled={locked}
                  sx={{ alignSelf: 'start' }}
                />
                <LinkLabelField
                  label={t('links.labelField')}
                  ariaLabel={t('links.labelNumbered', { n: i + 1 })}
                  value={l.label}
                  onChange={update(l.key, 'label')}
                  disabled={locked}
                  sx={{ alignSelf: 'start', [PHONE]: { gridColumn: 1, gridRow: 2 } }}
                />
                <IconAction
                  tone='danger'
                  label={t('links.removeNumbered', { n: i + 1 })}
                  title={t('common.remove')}
                  onClick={() => remove(l.key)}
                  disabled={locked}
                  sx={{ alignSelf: 'start', [PHONE]: { gridColumn: 2, gridRow: '1 / span 2', alignSelf: 'center' } }}
                >
                  <Trash2 size={16} aria-hidden='true' />
                </IconAction>
              </Box>
            </ListItem>
          ))}
        </List>
      )}

      {links.length < MAX_LINKS ? (
        <Box>
          <Button
            variant='outlined'
            color='inherit'
            size='small'
            startIcon={<Plus aria-hidden='true' size={16} />}
            onClick={add}
            disabled={locked}
          >
            {t('links.add')}
          </Button>
        </Box>
      ) : (
        <LimitHint max={MAX_LINKS} kind='links' />
      )}
    </FormControl>
  );
};

export default LinksField;
