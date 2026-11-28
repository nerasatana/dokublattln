import { useRef, useState } from 'react';
import { Check, ChevronDown, ClipboardList, Eye, FileText, Info, Link2, Paperclip, PencilLine, Table } from 'lucide-react';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Alert from '@mui/material/Alert';
import { alpha } from '@mui/material/styles';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { CATEGORIES } from '../../../shared/categories.js';
import AttachmentsField, { attachmentsForServer } from './AttachmentsField.jsx';
import LinksField, { linkErrors, linksForForm, linksForServer } from './LinksField.jsx';
import SimilarEntries from './SimilarEntries.jsx';
import MarkdownText from './MarkdownText.jsx';
import FormSection from './FormSection.jsx';
import { TABLE_TEMPLATE } from '../../../shared/markdown.js';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

export const EMPTY_VALUES = {
  title: '',
  category: '',
  tags: '', // a text "a, b" in the form – the server turns it into a list
  description: '',
  ocrText: '',
  attachments: [],
  links: [], // [{ url, label }]
};

// Same order as the form: on errors, focus jumps to the first missing field.
const REQUIRED_FIELDS = [
  ['title', (w) => w.title.trim(), 'Bitte einen Titel eingeben.'],
  ['category', (w) => w.category, 'Bitte eine Kategorie wählen.'],
  ['tags', (w) => w.tags.split(',').some((t) => t.trim()), 'Bitte mindestens einen Tag eingeben.'],
  ['description', (w) => w.description.trim(), 'Bitte eine Beschreibung eingeben.'],
];

/** onSave is only called when all required fields are filled and nothing is still uploading. */
export default function EntryForm({
  initialValues,
  onSave,
  onCancel,
  saving = false,
  buttonText = 'Speichern',
  ocrLabel = 'Erkannter Text',
  ocrPlaceholder = '',
  ocrHelp = '',
  checkSimilar = false,
  waitingFor = '', // e.g. photos still uploading outside the form: blocks saving with this text
}) {
  const [values, setValues] = useState(() => {
    const start = { ...EMPTY_VALUES, ...initialValues };
    return { ...start, links: linksForForm(start.links) };
  });
  const [error, setError] = useState({});
  const [linkError, setLinkError] = useState({}); // { [row key]: message }
  const [textPreview, setTextPreview] = useState(false); // text field: write or show formatted
  const textRef = useRef(null);
  // title, tags, description: the <input>/<textarea>; category: the field's root (the select is focused inside it)
  const refs = { title: useRef(null), category: useRef(null), tags: useRef(null), description: useRef(null) };

  function focusField(field) {
    if (field === 'category') refs.category.current?.querySelector('[role="combobox"]')?.focus();
    else refs[field].current?.focus();
  }

  const handleChange = (field) => (event) => {
    setValues((prev) => ({ ...prev, [field]: event.target.value }));
    if (error[field]) setError(({ [field]: _, ...rest }) => rest);
  };
  /** Inserts a table template at the cursor (on its own lines) and selects the first header cell. */
  function insertTable() {
    setTextPreview(false);
    const field = textRef.current;
    const text = values.ocrText;
    const at = field && document.activeElement === field ? field.selectionEnd : text.length;
    const before = text.slice(0, at);
    const after = text.slice(at);
    const lead = before === '' || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
    const tail = after === '' || after.startsWith('\n') ? '' : '\n';
    const next = before + lead + TABLE_TEMPLATE + tail + after;
    setValues((prev) => ({ ...prev, ocrText: next }));
    const start = before.length + lead.length + 2; // inside "| Spalte 1"
    requestAnimationFrame(() => {
      const el = textRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(start, start + 'Spalte 1'.length);
    });
  }

  const setAttachments = (updater) => setValues((prev) => ({ ...prev, attachments: updater(prev.attachments) }));
  const setLinks = (updater) => setValues((prev) => ({ ...prev, links: updater(prev.links) }));
  const pdfUploading = values.attachments.some((a) => a.status === 'loading');

  function submit(event) {
    event.preventDefault();
    const newErrors = {};
    for (const [field, isFilled, message] of REQUIRED_FIELDS) {
      if (!isFilled(values)) newErrors[field] = message;
    }
    setError(newErrors);

    const newLinkErrors = linkErrors(values.links);
    setLinkError(newLinkErrors);

    const firstMissing = REQUIRED_FIELDS.find(([field]) => newErrors[field]);
    if (firstMissing) {
      focusField(firstMissing[0]);
      return;
    }
    const firstBadLink = values.links.find((l) => newLinkErrors[l.key]);
    if (firstBadLink) {
      document.getElementById(`${firstBadLink.key}-url`)?.focus();
      return;
    }
    if (pdfUploading || waitingFor) return;
    onSave({ ...values, attachments: attachmentsForServer(values.attachments), links: linksForServer(values.links) });
  }

  /** Props shared by the required fields: label, error state and message (or help text). */
  const requiredProps = (field, label, help = '') => ({
    id: field,
    label,
    required: true,
    fullWidth: true,
    value: values[field],
    onChange: handleChange(field),
    error: Boolean(error[field]),
    helperText: error[field] || help || undefined,
  });

  const errorCount = Object.keys(error).length;

  return (
    <form className="entry-form" onSubmit={submit} noValidate>
      <FormSection Icon={ClipboardList} title="Grunddaten" hint="Mit * markierte Felder sind Pflichtfelder.">
        <TextField {...requiredProps('title', 'Titel')} inputRef={refs.title} slotProps={{ htmlInput: { maxLength: 200 } }} />

        <TextField {...requiredProps('category', 'Kategorie')} ref={refs.category} select>
          {CATEGORIES.map((k) => (
            <MenuItem key={k} value={k}>
              {k}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          {...requiredProps('tags', 'Tags', 'Mehrere Tags mit Komma trennen, z. B. „Küche, Wartung“.')}
          inputRef={refs.tags}
        />

        <TextField
          {...requiredProps('description', 'Beschreibung', 'In eigenen Worten: Worum geht es, wo befindet es sich, wer ist zuständig?')}
          inputRef={refs.description}
          multiline
          minRows={4}
        />
      </FormSection>

      <FormSection
        Icon={FileText}
        title={ocrLabel}
        titleId="ocr-label"
        hint={ocrHelp}
        hintId="ocr-help"
        actions={
          <Stack direction="row" className="md-toolbar" role="group" aria-label="Textfeld">
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              startIcon={<Table aria-hidden="true" size={16} />}
              onClick={insertTable}
              disabled={saving}
            >
              Tabelle einfügen
            </Button>
            <ToggleButtonGroup
              size="small"
              color="primary"
              exclusive
              value={textPreview ? 'preview' : 'write'}
              onChange={(_, value) => value && setTextPreview(value === 'preview')}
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
        }
      >
        {/* Markdown help: short hint in the summary, cheat sheet when opened */}
        <Accordion
          disableGutters
          elevation={0}
          slotProps={{ region: { id: 'md-help-content', 'aria-labelledby': 'md-help-summary' } }}
          sx={(theme) => ({
            border: '1px solid',
            borderColor: alpha(theme.palette.info.main, 0.35),
            borderRadius: 'var(--radius-small)',
            background: alpha(theme.palette.info.main, 0.07),
            '&::before': { display: 'none' }, // MUI's divider line between stacked accordions
          })}
        >
          <AccordionSummary
            id="md-help-summary"
            aria-controls="md-help-content"
            expandIcon={<ChevronDown aria-hidden="true" size={18} />}
            sx={{ '& .MuiAccordionSummary-content': { alignItems: 'center', gap: '0.6rem' } }}
          >
            <Box component="span" aria-hidden="true" sx={{ display: 'flex', color: 'info.main' }}>
              <Info size={18} />
            </Box>
            <span id="md-info">
              <strong>Markdown möglich:</strong> fett, Listen, Tabellen und mehr – Kurzanleitung anzeigen
            </span>
          </AccordionSummary>
          <AccordionDetails className="md-help" sx={{ pt: 0 }}>
            <Typography>
              Hier kannst du mit Markdown schreiben. „Vorschau“ oben rechts zeigt das Ergebnis.
            </Typography>
            <table>
              <thead>
                <tr>
                  <th scope="col">Du schreibst</th>
                  <th scope="col">Ergebnis</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code>**fett**</code>, <code>*kursiv*</code></td>
                  <td><strong>fett</strong>, <em>kursiv</em></td>
                </tr>
                <tr>
                  <td><code>## Überschrift</code></td>
                  <td>Zwischenüberschrift</td>
                </tr>
                <tr>
                  <td><code>- Punkt</code> oder <code>1. Punkt</code></td>
                  <td>Aufzählung bzw. nummerierte Liste</td>
                </tr>
                <tr>
                  <td><code>| A | B |</code>, darunter <code>| --- | --- |</code></td>
                  <td>Tabelle (Knopf „Tabelle einfügen“)</td>
                </tr>
                <tr>
                  <td><code>[Text](https://…)</code></td>
                  <td>Link</td>
                </tr>
              </tbody>
            </table>
            <Typography>Zeilenumbrüche bleiben wie geschrieben erhalten.</Typography>
          </AccordionDetails>
        </Accordion>
        {textPreview ? (
          <Box className="md-preview" aria-labelledby="ocr-label" role="region">
            <MarkdownText text={values.ocrText} />
          </Box>
        ) : (
          <TextField
            id="ocr-text"
            inputRef={textRef}
            multiline
            minRows={12}
            fullWidth
            value={values.ocrText}
            onChange={handleChange('ocrText')}
            placeholder={ocrPlaceholder}
            slotProps={{
              htmlInput: {
                'aria-labelledby': 'ocr-label',
                'aria-describedby': [ocrHelp && 'ocr-help', 'md-info'].filter(Boolean).join(' '),
              },
            }}
          />
        )}
      </FormSection>

      <FormSection Icon={Paperclip} title="PDF-Anhänge">
        <AttachmentsField attachments={values.attachments} setAttachments={setAttachments} locked={saving} hideLegend />
      </FormSection>

      <FormSection Icon={Link2} title="Links">
        <LinksField
          links={values.links}
          setLinks={setLinks}
          errors={linkError}
          onFix={(key) => setLinkError(({ [key]: _, ...rest }) => rest)}
          locked={saving}
          hideLegend
        />
      </FormSection>

      {/* Right above "Speichern": noticeable without anything jumping while typing */}
      {checkSimilar && <SimilarEntries title={values.title} tags={values.tags} text={values.ocrText} />}

      {errorCount > 0 && (
        <Alert severity="error">
          {errorCount === 1 ? 'Ein Pflichtfeld fehlt noch.' : `${errorCount} Pflichtfelder fehlen noch.`} Bitte ergänzen.
        </Alert>
      )}
      {errorCount === 0 && Object.keys(linkError).length > 0 && (
        <Alert severity="error">Bitte die markierten Links prüfen.</Alert>
      )}

      <Stack direction="row" className="button-row form-actions">
        <Button
          type="submit"
          variant="contained"
          startIcon={<Check aria-hidden="true" size={18} strokeWidth={2.5} />}
          disabled={saving || pdfUploading || Boolean(waitingFor)}
        >
          {saving ? 'Wird gespeichert …' : pdfUploading ? 'PDF wird noch gelesen …' : waitingFor || buttonText}
        </Button>
        {onCancel && (
          <Button variant="outlined" color="inherit" onClick={onCancel} disabled={saving}>
            Abbrechen
          </Button>
        )}
      </Stack>
    </form>
  );
}
