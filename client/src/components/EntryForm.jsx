import { useMemo, useRef, useState } from 'react';
import { Check, ClipboardList, FileText, Link2, Paperclip } from 'lucide-react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useCategories } from '../categoryStyle.jsx';
import { setTask, TABLE_TEMPLATE } from '../../../shared/markdown.js';
import AttachmentsField, { attachmentsForServer } from './AttachmentsField.jsx';
import LinksField, { linkErrors, linksForForm, linksForServer } from './LinksField.jsx';
import SimilarEntries from './SimilarEntries.jsx';
import TagInput, { tagList } from './TagInput.jsx';
import MarkdownText from './MarkdownText.jsx';
import MarkdownToolbar from './MarkdownToolbar.jsx';
import MarkdownHelp, { MARKDOWN_HINT_ID } from './MarkdownHelp.jsx';
import FormSection from './FormSection.jsx';
import ButtonRow from './ButtonRow.jsx';
import SecondaryButton from './SecondaryButton.jsx';
import { useLeaveGuard } from './useLeaveGuard.jsx';

const EMPTY_VALUES = {
  title: '',
  category: '',
  tags: '', // "a, b" – the server turns it into a list
  description: '',
  ocrText: '',
  attachments: [],
  links: [],
};

const REQUIRED_FIELDS = [
  ['title', (w) => w.title.trim(), 'Bitte einen Titel eingeben.'],
  ['category', (w) => w.category, 'Bitte eine Kategorie wählen.'],
  ['tags', (w) => tagList(w.tags).length > 0, 'Bitte mindestens einen Tag eingeben.'],
  ['description', (w) => w.description.trim(), 'Bitte eine Beschreibung eingeben.'],
];

const comparable = (v) =>
  JSON.stringify({
    title: v.title,
    category: v.category,
    tags: v.tags,
    description: v.description,
    ocrText: v.ocrText,
    links: linksForServer(v.links),
    attachments: v.attachments.filter((a) => a.status !== 'error').map((a) => a.file ?? a.inboxId ?? 'loading'),
  });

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
  waitingFor = '', // blocks saving with this text
  changedOutside = false, // e.g. changed photos: counts as unsaved changes
}) {
  const [start] = useState(() => {
    const v = { ...EMPTY_VALUES, ...initialValues };
    return { ...v, links: linksForForm(v.links) };
  });
  const [values, setValues] = useState(start);
  const categoryNames = useCategories().map((c) => c.name);
  // The current value stays selectable while the list loads
  const categoryOptions =
    values.category && !categoryNames.includes(values.category) ? [values.category, ...categoryNames] : categoryNames;
  const startSnapshot = useMemo(() => comparable(start), [start]);
  const dirty = changedOutside || comparable(values) !== startSnapshot;
  const guard = useLeaveGuard(dirty);

  const [error, setError] = useState({});
  const [linkError, setLinkError] = useState({});
  const [textPreview, setTextPreview] = useState(false);
  const textRef = useRef(null);
  const refs = { title: useRef(null), category: useRef(null), tags: useRef(null), description: useRef(null) };

  function focusField(field) {
    if (field === 'category') refs.category.current?.querySelector('[role="combobox"]')?.focus();
    else refs[field].current?.focus();
  }

  const handleChange = (field) => (event) => {
    setValues((prev) => ({ ...prev, [field]: event.target.value }));
    if (error[field]) setError(({ [field]: _, ...rest }) => rest);
  };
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
    const start = before.length + lead.length + 2;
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
    save();
  }

  // The page navigates away inside onSave, which must not be stopped. onSave resolves to true only
  // when saved – otherwise the protection is on again.
  async function save() {
    guard.allowLeave(true);
    let saved = false;
    try {
      saved = await onSave({
        ...values,
        attachments: attachmentsForServer(values.attachments),
        links: linksForServer(values.links),
      });
    } finally {
      if (!saved) guard.allowLeave(false);
    }
  }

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
        <TextField
          {...requiredProps('title', 'Titel')}
          inputRef={refs.title}
          slotProps={{ htmlInput: { maxLength: 200 } }}
        />

        <TextField {...requiredProps('category', 'Kategorie')} ref={refs.category} select>
          {categoryOptions.map((k) => (
            <MenuItem key={k} value={k}>
              {k}
            </MenuItem>
          ))}
        </TextField>

        <TagInput
          {...requiredProps(
            'tags',
            'Tags',
            'Vorhandene Tags auswählen oder neue eintippen – Enter oder Komma fügt einen Tag hinzu.',
          )}
          onChange={(tags) => handleChange('tags')({ target: { value: tags } })}
          inputRef={refs.tags}
        />

        <TextField
          {...requiredProps(
            'description',
            'Beschreibung',
            'In eigenen Worten: Worum geht es, wo befindet es sich, wer ist zuständig?',
          )}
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
          <MarkdownToolbar
            preview={textPreview}
            onPreviewChange={setTextPreview}
            onInsertTable={insertTable}
            disabled={saving}
          />
        }
      >
        <MarkdownHelp />
        {textPreview ? (
          <Box className="md-preview" aria-labelledby="ocr-label" role="region">
            <MarkdownText
              text={values.ocrText}
              onToggleTask={(index, checked) =>
                setValues((prev) => ({ ...prev, ocrText: setTask(prev.ocrText, index, checked) ?? prev.ocrText }))
              }
            />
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
                'aria-describedby': [ocrHelp && 'ocr-help', MARKDOWN_HINT_ID].filter(Boolean).join(' '),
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

      {checkSimilar && <SimilarEntries title={values.title} tags={values.tags} text={values.ocrText} />}

      {errorCount > 0 && (
        <Alert severity="error">
          {errorCount === 1 ? 'Ein Pflichtfeld fehlt noch.' : `${errorCount} Pflichtfelder fehlen noch.`} Bitte
          ergänzen.
        </Alert>
      )}
      {errorCount === 0 && Object.keys(linkError).length > 0 && (
        <Alert severity="error">Bitte die markierten Links prüfen.</Alert>
      )}

      <ButtonRow className="form-actions">
        <Button
          type="submit"
          variant="contained"
          startIcon={<Check aria-hidden="true" size={18} strokeWidth={2.5} />}
          disabled={saving || pdfUploading || Boolean(waitingFor)}
        >
          {saving ? 'Wird gespeichert …' : pdfUploading ? 'PDF wird noch gelesen …' : waitingFor || buttonText}
        </Button>
        {onCancel && (
          <SecondaryButton onClick={onCancel} disabled={saving}>
            Abbrechen
          </SecondaryButton>
        )}
      </ButtonRow>
      {guard.dialog}
    </form>
  );
}
