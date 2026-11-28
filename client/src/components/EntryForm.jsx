import { useRef, useState } from 'react';
import { Check, Eye, PencilLine, Table } from 'lucide-react';
import { CATEGORIES } from '../../../shared/categories.js';
import AttachmentsField, { attachmentsForServer } from './AttachmentsField.jsx';
import LinksField, { linkErrors, linksForForm, linksForServer } from './LinksField.jsx';
import SimilarEntries from './SimilarEntries.jsx';
import MarkdownText from './MarkdownText.jsx';
import { TABLE_TEMPLATE } from '../../../shared/markdown.js';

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
  const refs = { title: useRef(null), category: useRef(null), tags: useRef(null), description: useRef(null) };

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
      refs[firstMissing[0]].current?.focus();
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

  const requiredProps = (field, helpId) => ({
    id: field,
    ref: refs[field],
    required: true,
    'aria-required': 'true',
    'aria-invalid': error[field] ? 'true' : undefined,
    'aria-describedby': [helpId, error[field] && `${field}-error`].filter(Boolean).join(' ') || undefined,
  });
  const errorText = (field) =>
    error[field] && (
      <p id={`${field}-error`} className="field-error">
        {error[field]}
      </p>
    );
  const requiredHint = <span className="field-tag">(Pflichtfeld)</span>;

  const errorCount = Object.keys(error).length;

  return (
    <form className="entry-form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="title">Titel {requiredHint}</label>
        <input {...requiredProps('title')} value={values.title} onChange={handleChange('title')} maxLength={200} />
        {errorText('title')}
      </div>

      <div className="field">
        <label htmlFor="category">Kategorie {requiredHint}</label>
        <select {...requiredProps('category')} value={values.category} onChange={handleChange('category')}>
          <option value="">– Bitte wählen –</option>
          {CATEGORIES.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
        {errorText('category')}
      </div>

      <div className="field">
        <label htmlFor="tags">Tags {requiredHint}</label>
        <input {...requiredProps('tags', 'tags-help')} value={values.tags} onChange={handleChange('tags')} />
        <p id="tags-help" className="field-help">
          Mehrere Tags mit Komma trennen, z. B. „Küche, Wartung“.
        </p>
        {errorText('tags')}
      </div>

      <div className="field">
        <label htmlFor="description">Beschreibung {requiredHint}</label>
        <p id="description-help" className="field-help field-help-top">
          In eigenen Worten: Worum geht es, wo befindet es sich, wer ist zuständig?
        </p>
        <textarea
          {...requiredProps('description', 'description-help')}
          rows={4}
          value={values.description}
          onChange={handleChange('description')}
        />
        {errorText('description')}
      </div>

      <div className="field">
        <div className="md-field-head">
          {/* In preview the textarea is hidden: the label then points nowhere, so it becomes plain text */}
          {textPreview ? (
            <span className="label-text" id="ocr-label">
              {ocrLabel}
            </span>
          ) : (
            <label htmlFor="ocr-text" id="ocr-label">
              {ocrLabel}
            </label>
          )}
          <div className="md-toolbar" role="group" aria-label="Textfeld">
            <button type="button" className="md-tool" onClick={insertTable} disabled={saving}>
              <Table aria-hidden="true" size={16} />
              Tabelle einfügen
            </button>
            <div className="md-switch" role="group" aria-label="Ansicht des Textfelds">
              <button type="button" aria-pressed={!textPreview} onClick={() => setTextPreview(false)}>
                <PencilLine aria-hidden="true" size={16} />
                Schreiben
              </button>
              <button type="button" aria-pressed={textPreview} onClick={() => setTextPreview(true)}>
                <Eye aria-hidden="true" size={16} />
                Vorschau
              </button>
            </div>
          </div>
        </div>
        {ocrHelp && (
          <p id="ocr-help" className="field-help field-help-top">
            {ocrHelp}
          </p>
        )}
        {textPreview ? (
          <div className="md-preview" aria-labelledby="ocr-label" role="region">
            <MarkdownText text={values.ocrText} />
          </div>
        ) : (
          <textarea
            id="ocr-text"
            ref={textRef}
            aria-describedby={['md-help', ocrHelp && 'ocr-help'].filter(Boolean).join(' ')}
            rows={12}
            value={values.ocrText}
            onChange={handleChange('ocrText')}
            placeholder={ocrPlaceholder}
          />
        )}
        <details className="md-help">
          <summary id="md-help">Formatierung mit Markdown möglich – Kurzanleitung</summary>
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
          <p>Zeilenumbrüche bleiben wie geschrieben erhalten.</p>
        </details>
      </div>

      <AttachmentsField attachments={values.attachments} setAttachments={setAttachments} locked={saving} />

      <LinksField
        links={values.links}
        setLinks={setLinks}
        errors={linkError}
        onFix={(key) => setLinkError(({ [key]: _, ...rest }) => rest)}
        locked={saving}
      />

      {/* Right above "Speichern": noticeable without anything jumping while typing */}
      {checkSimilar && <SimilarEntries title={values.title} tags={values.tags} text={values.ocrText} />}

      {errorCount > 0 && (
        <p className="field-error form-error" role="alert">
          {errorCount === 1 ? 'Ein Pflichtfeld fehlt noch.' : `${errorCount} Pflichtfelder fehlen noch.`} Bitte
          ergänzen.
        </p>
      )}
      {errorCount === 0 && Object.keys(linkError).length > 0 && (
        <p className="field-error form-error" role="alert">
          Bitte die markierten Links prüfen.
        </p>
      )}

      <div className="button-row form-actions">
        <button type="submit" className="btn" disabled={saving || pdfUploading || Boolean(waitingFor)}>
          <Check aria-hidden="true" size={18} strokeWidth={2.5} />
          {saving ? 'Wird gespeichert …' : pdfUploading ? 'PDF wird noch gelesen …' : waitingFor || buttonText}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>
            Abbrechen
          </button>
        )}
      </div>
    </form>
  );
}
