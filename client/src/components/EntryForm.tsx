import { useMemo, useRef, useState, type FormEvent, type SetStateAction } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ClipboardList, FileText, Link2, Paperclip } from 'lucide-react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useCategories } from '../categoryStyle.tsx';
import { setTask, tableTemplate } from '#shared/markdown.ts';
import AttachmentsField, { attachmentsForServer, type AttachmentItem } from './AttachmentsField.tsx';
import LinksField, { linkErrors, linksForForm, linksForServer, type LinkErrors, type LinkRow } from './LinksField.tsx';
import SimilarEntries from './SimilarEntries.tsx';
import TagInput, { tagList } from './TagInput.tsx';
import MarkdownText from './MarkdownText.tsx';
import MarkdownToolbar from './MarkdownToolbar.tsx';
import MarkdownHelp, { MARKDOWN_HINT_ID } from './MarkdownHelp.tsx';
import FormSection from './FormSection.tsx';
import StyledFormActions from './shared/StyledFormActions.tsx';
import { StyledEntryForm, StyledMarkdownPreview } from './StyledEntryForm.tsx';
import { useLeaveGuard } from './useLeaveGuard.tsx';
import type { AttachmentRequest, Link } from '#shared/types.ts';

interface FormValues {
  title: string;
  category: string;
  tags: string;
  description: string;
  ocrText: string;
  attachments: AttachmentItem[];
  links: LinkRow[];
}

export type EntryFormInitial = Partial<Omit<FormValues, 'links'>> & { links?: Link[] };

export type EntryFormResult = Omit<FormValues, 'attachments' | 'links'> & {
  attachments: AttachmentRequest[];
  links: Link[];
};

type TextField = 'title' | 'category' | 'tags' | 'description' | 'ocrText';
type RequiredField = Exclude<TextField, 'ocrText'>;

const EMPTY_VALUES: Omit<FormValues, 'links'> & { links: Link[] } = {
  title: '',
  category: '',
  tags: '', // "a, b" – the server turns it into a list
  description: '',
  ocrText: '',
  attachments: [],
  links: [],
};

// Error texts are message keys, translated when shown
const REQUIRED_FIELDS = [
  ['title', (w: FormValues) => w.title.trim(), 'entryForm.titleMissing'],
  ['category', (w: FormValues) => w.category, 'entryForm.categoryMissing'],
  ['tags', (w: FormValues) => tagList(w.tags).length > 0, 'entryForm.tagsMissing'],
  ['description', (w: FormValues) => w.description.trim(), 'entryForm.descriptionMissing'],
] as const satisfies readonly (readonly [RequiredField, (w: FormValues) => unknown, string])[];

type FieldErrors = Partial<Record<TextField, (typeof REQUIRED_FIELDS)[number][2]>>;

const comparable = (v: FormValues) =>
  JSON.stringify({
    title: v.title,
    category: v.category,
    tags: v.tags,
    description: v.description,
    ocrText: v.ocrText,
    links: linksForServer(v.links),
    attachments: v.attachments.filter((a) => a.status !== 'error').map((a) => a.file ?? a.inboxId ?? 'loading'),
  });

interface EntryFormProps {
  initialValues: EntryFormInitial;
  /** Resolves to true only when saved */
  onSave: (values: EntryFormResult) => Promise<boolean | undefined>;
  onCancel?: () => void;
  saving?: boolean;
  buttonText?: string;
  ocrLabel?: string;
  ocrPlaceholder?: string;
  ocrHelp?: string;
  checkSimilar?: boolean;
  waitingFor?: string;
  changedOutside?: boolean;
}

const EntryForm = ({
  initialValues,
  onSave,
  onCancel,
  saving = false,
  buttonText,
  ocrLabel,
  ocrPlaceholder = '',
  ocrHelp = '',
  checkSimilar = false,
  waitingFor = '', // blocks saving with this text
  changedOutside = false, // e.g. changed photos: counts as unsaved changes
}: EntryFormProps) => {
  const { t } = useTranslation();
  const [start] = useState((): FormValues => {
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

  const [error, setError] = useState<FieldErrors>({});
  const [linkError, setLinkError] = useState<LinkErrors>({});
  const [textPreview, setTextPreview] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const refs = {
    title: useRef<HTMLInputElement>(null),
    category: useRef<HTMLDivElement>(null),
    tags: useRef<HTMLInputElement>(null),
    description: useRef<HTMLTextAreaElement>(null),
  };

  const focusField = (field: RequiredField) => {
    if (field === 'category') refs.category.current?.querySelector<HTMLElement>('[role="combobox"]')?.focus();
    else refs[field].current?.focus();
  };

  const handleChange = (field: TextField) => (event: { target: { value: string } }) => {
    setValues((prev) => ({ ...prev, [field]: event.target.value }));
    if (error[field]) setError(({ [field]: _, ...rest }) => rest);
  };
  const insertTable = () => {
    setTextPreview(false);
    const field = textRef.current;
    const text = values.ocrText;
    const at = field && document.activeElement === field ? field.selectionEnd : text.length;
    const before = text.slice(0, at);
    const after = text.slice(at);
    const lead = before === '' || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
    const tail = after === '' || after.startsWith('\n') ? '' : '\n';
    const column = t('entryForm.tableColumn', { n: 1 });
    const template = tableTemplate(column, t('entryForm.tableColumn', { n: 2 }), t('entryForm.tableCell'));
    const next = before + lead + template + tail + after;
    setValues((prev) => ({ ...prev, ocrText: next }));
    const start = before.length + lead.length + 2;
    requestAnimationFrame(() => {
      const el = textRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(start, start + column.length);
    });
  };

  const setAttachments = (update: SetStateAction<AttachmentItem[]>) =>
    setValues((prev) => ({
      ...prev,
      attachments: typeof update === 'function' ? update(prev.attachments) : update,
    }));
  const setLinks = (update: SetStateAction<LinkRow[]>) =>
    setValues((prev) => ({ ...prev, links: typeof update === 'function' ? update(prev.links) : update }));
  const pdfUploading = values.attachments.some((a) => a.status === 'loading');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const newErrors: FieldErrors = {};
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
    void save();
  };

  // The page navigates away inside onSave, which must not be stopped. onSave resolves to true only
  // when saved – otherwise the protection is on again.
  const save = async () => {
    guard.allowLeave(true);
    let saved = false;
    try {
      saved = Boolean(
        await onSave({
          ...values,
          attachments: attachmentsForServer(values.attachments),
          links: linksForServer(values.links),
        }),
      );
    } finally {
      if (!saved) guard.allowLeave(false);
    }
  };

  const requiredProps = (field: RequiredField, label: string, help = '') => ({
    id: field,
    label,
    required: true,
    fullWidth: true,
    value: values[field],
    onChange: handleChange(field),
    error: Boolean(error[field]),
    helperText: error[field] ? t(error[field]) : help || undefined,
  });

  const errorCount = Object.keys(error).length;

  return (
    <StyledEntryForm component='form' variant='outlined' onSubmit={submit} noValidate>
      <FormSection Icon={ClipboardList} title={t('entryForm.basics')} hint={t('entryForm.requiredHint')}>
        <TextField
          {...requiredProps('title', t('entryForm.title'))}
          inputRef={refs.title}
          slotProps={{ htmlInput: { maxLength: 200 } }}
        />

        <TextField {...requiredProps('category', t('entryForm.category'))} ref={refs.category} select>
          {categoryOptions.map((k) => (
            <MenuItem key={k} value={k}>
              {k}
            </MenuItem>
          ))}
        </TextField>

        <TagInput
          {...requiredProps('tags', t('tags.label'), t('entryForm.tagsHelp'))}
          onChange={(tags) => handleChange('tags')({ target: { value: tags } })}
          inputRef={refs.tags}
        />

        <TextField
          {...requiredProps('description', t('entryForm.description'), t('entryForm.descriptionHelp'))}
          inputRef={refs.description}
          multiline
          minRows={4}
        />
      </FormSection>

      <FormSection
        Icon={FileText}
        title={ocrLabel ?? t('entryForm.ocrLabel')}
        titleId='ocr-label'
        hint={ocrHelp}
        hintId='ocr-help'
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
          <StyledMarkdownPreview aria-labelledby='ocr-label' role='region'>
            <MarkdownText
              text={values.ocrText}
              onToggleTask={(index, checked) =>
                setValues((prev) => ({ ...prev, ocrText: setTask(prev.ocrText, index, checked) ?? prev.ocrText }))
              }
            />
          </StyledMarkdownPreview>
        ) : (
          <TextField
            id='ocr-text'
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

      <FormSection Icon={Paperclip} title={t('attachments.label')}>
        <AttachmentsField attachments={values.attachments} setAttachments={setAttachments} locked={saving} hideLegend />
      </FormSection>

      <FormSection Icon={Link2} title={t('links.label')}>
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

      {errorCount > 0 && <Alert severity='error'>{t('entryForm.missing', { count: errorCount })}</Alert>}
      {errorCount === 0 && Object.keys(linkError).length > 0 && (
        <Alert severity='error'>{t('entryForm.checkLinks')}</Alert>
      )}

      <StyledFormActions sticky>
        <Button
          type='submit'
          variant='contained'
          startIcon={<Check aria-hidden='true' size={18} strokeWidth={2.5} />}
          disabled={saving || pdfUploading || Boolean(waitingFor)}
        >
          {saving
            ? t('entryForm.saving')
            : pdfUploading
              ? t('entryForm.pdfReading')
              : waitingFor || buttonText || t('common.save')}
        </Button>
        {onCancel && (
          <Button variant='outlined' color='inherit' onClick={onCancel} disabled={saving}>
            {t('common.cancel')}
          </Button>
        )}
      </StyledFormActions>
      {guard.dialog}
    </StyledEntryForm>
  );
};

export default EntryForm;
