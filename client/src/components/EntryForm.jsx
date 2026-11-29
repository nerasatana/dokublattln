import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ClipboardList, FileText, History, Link2, Paperclip } from 'lucide-react';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { CATEGORIES } from '../../../shared/categories.js';
import { TABLE_TEMPLATE } from '../../../shared/markdown.js';
import AttachmentsField, { attachmentsForServer } from './AttachmentsField.jsx';
import LinksField, { linkErrors, linksForForm, linksForServer } from './LinksField.jsx';
import SimilarEntries from './SimilarEntries.jsx';
import MarkdownText from './MarkdownText.jsx';
import MarkdownToolbar from './MarkdownToolbar.jsx';
import MarkdownHelp, { MARKDOWN_HINT_ID } from './MarkdownHelp.jsx';
import FormSection from './FormSection.jsx';
import ButtonRow from './ButtonRow.jsx';
import SecondaryButton from './SecondaryButton.jsx';
import { useLeaveGuard } from './useLeaveGuard.jsx';
import { loadDraft, removeDraft, saveDraft } from '../drafts.js';
import { formatDate } from '../helpers.js';

const EMPTY_VALUES = {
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

const DRAFT_DELAY_MS = 500;

/** The text fields as stored in a draft (links without empty rows and row keys) */
const draftValues = (v) => ({
  title: v.title,
  category: v.category,
  tags: v.tags,
  description: v.description,
  ocrText: v.ocrText,
  links: linksForServer(v.links),
});

/** Everything the user can change in the form, as a string – for "has anything changed?" */
const comparable = (v) =>
  JSON.stringify({
    ...draftValues(v),
    // PDFs still being read count as a change too; failed ones don't (they are never saved)
    attachments: v.attachments.filter((a) => a.status !== 'error').map((a) => a.file ?? a.inboxId ?? 'loading'),
  });

/**
 * onSave is only called when all required fields are filled and nothing is still uploading.
 * Unsaved changes are protected: leaving the page asks first, and with a draftKey the text is kept
 * as a draft in the browser and offered again next time (draftBase: the entry's "updated" time).
 */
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
  changedOutside = false, // e.g. photos changed next to the form: counts as unsaved changes
  draftKey = '',
  draftBase = null,
}) {
  const [start] = useState(() => {
    const v = { ...EMPTY_VALUES, ...initialValues };
    return { ...v, links: linksForForm(v.links) };
  });
  const [values, setValues] = useState(start);
  // A draft from an earlier visit that differs from the start values: offered until restored or discarded
  const [draftOffer, setDraftOffer] = useState(() => {
    const draft = draftKey ? loadDraft(draftKey) : null;
    if (!draft) return null;
    const differs = JSON.stringify(draft.values) !== JSON.stringify(draftValues(start));
    if (!differs) removeDraft(draftKey);
    return differs ? draft : null;
  });

  const startSnapshot = useMemo(() => comparable(start), [start]);
  const dirty = changedOutside || comparable(values) !== startSnapshot;
  const guard = useLeaveGuard(dirty, { onDiscard: () => draftKey && removeDraft(draftKey) });

  // Keep the text as a draft shortly after typing; back to the start values → no draft needed.
  // While an old draft is still offered, it is left alone.
  const draftText = JSON.stringify(draftValues(values));
  const startDraftText = JSON.stringify(draftValues(start));
  useEffect(() => {
    if (!draftKey || draftOffer) return;
    if (draftText === startDraftText) {
      removeDraft(draftKey);
      return;
    }
    const timer = setTimeout(() => saveDraft(draftKey, JSON.parse(draftText), draftBase), DRAFT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draftKey, draftOffer, draftText, startDraftText, draftBase]);

  function restoreDraft() {
    const { links, ...text } = draftOffer.values;
    setValues((prev) => ({ ...prev, ...text, links: linksForForm(links) }));
    setDraftOffer(null);
  }

  function discardDraft() {
    removeDraft(draftKey);
    setDraftOffer(null);
  }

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
    save();
  }

  // The page navigates away inside onSave once the server accepted it – that must not be stopped.
  // onSave shows its own errors and resolves to true only when saved; otherwise the protection is on again.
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
      if (saved && draftKey) removeDraft(draftKey);
      if (!saved) guard.allowLeave(false);
    }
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
      {draftOffer && (
        <DraftOffer
          draft={draftOffer}
          changedSince={Boolean(draftBase) && draftOffer.base !== draftBase}
          onRestore={restoreDraft}
          onDiscard={discardDraft}
        />
      )}
      <FormSection Icon={ClipboardList} title="Grunddaten" hint="Mit * markierte Felder sind Pflichtfelder.">
        <TextField
          {...requiredProps('title', 'Titel')}
          inputRef={refs.title}
          slotProps={{ htmlInput: { maxLength: 200 } }}
        />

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

      {/* Right above "Speichern": noticeable without anything jumping while typing */}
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

/** "There is an unsaved draft from …" with restore / discard. Photos and PDFs are not part of drafts. */
function DraftOffer({ draft, changedSince, onRestore, onDiscard }) {
  return (
    <Alert severity="warning" icon={<History size={20} />} role="status">
      <AlertTitle>Ungespeicherter Entwurf vom {formatDate(draft.saved)}</AlertTitle>
      <Typography sx={{ m: 0 }}>
        Beim letzten Mal wurden Änderungen nicht gespeichert. Der Entwurf enthält nur die Texte und Links, keine Fotos
        oder PDFs.
        {changedSince && ' Achtung: Der Eintrag wurde seitdem gespeichert – der Entwurf ersetzt die neueren Texte.'}
      </Typography>
      <ButtonRow sx={{ mt: '0.75rem' }}>
        <Button variant="contained" size="small" onClick={onRestore}>
          Entwurf wiederherstellen
        </Button>
        <SecondaryButton size="small" onClick={onDiscard}>
          Verwerfen
        </SecondaryButton>
      </ButtonRow>
    </Alert>
  );
}
