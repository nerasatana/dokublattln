import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MAX_PHOTO_BYTES } from '../../shared/limits.js';

export function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '–';
  return date.toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatSize(bytes) {
  if (bytes == null) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toLocaleString('de-DE', { maximumFractionDigits: 1 })} MB`;
}

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `Dokublattln – ${title}` : 'Dokublattln';
  }, [title]);
}

/** Reads a message passed via navigate(…, { state: { message } }) and removes it from history, so a reload does not repeat it. */
export function useFlashMessage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [message] = useState(location.state?.message ?? '');

  useEffect(() => {
    if (location.state?.message) {
      // Remove only the message – other state (e.g. the pager list) stays
      const { message: _, ...rest } = location.state;
      navigate(location.pathname + location.search, { replace: true, state: Object.keys(rest).length ? rest : null });
    }
    // Only on first render: the message is read once, later navigation must not trigger it again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return message;
}

/** "Kühlschrank – Temperatur prüfen!" → "20261121_kuehlschrank_temperatur_pruefen" (the browser appends .pdf) */
export function pdfFileName(title, date = new Date()) {
  const twoDigits = (n) => String(n).padStart(2, '0');
  const day = `${date.getFullYear()}${twoDigits(date.getMonth() + 1)}${twoDigits(date.getDate())}`;
  const part = String(title ?? '')
    .toLocaleLowerCase('de')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/\p{M}/gu, '') // strip remaining accents: é → e
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80)
    .replace(/_+$/, '');
  return part ? `${day}_${part}` : day;
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Checked in the browser first – the server checks again anyway. '' = fine. */
export function imageFileError(file) {
  if (!IMAGE_TYPES.includes(file.type)) return 'Kein Bild im Format JPG, PNG oder WebP.';
  if (file.size > MAX_PHOTO_BYTES) return `Zu groß (maximal ${MAX_PHOTO_BYTES / 1024 / 1024} MB).`;
  return '';
}
