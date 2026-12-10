import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MAX_PHOTO_BYTES } from '#shared/limits.ts';
import i18n, { currentLocale } from './i18n.ts';

export const formatDate = (iso: string | number | Date): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '–';
  return date.toLocaleString(currentLocale(), { dateStyle: 'medium', timeStyle: 'short' });
};

export const formatSize = (bytes: number | null | undefined): string => {
  if (bytes == null) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toLocaleString(currentLocale(), { maximumFractionDigits: 1 })} MB`;
};

export const usePageTitle = (title: string | null | undefined) => {
  useEffect(() => {
    document.title = title ? `Dokublattln – ${title}` : 'Dokublattln';
  }, [title]);
};

/** Reads a message passed via navigate state and removes it from history, so a reload does not repeat it. */
export const useFlashMessage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as { message?: string } | null;
  const [message] = useState(state?.message ?? '');

  useEffect(() => {
    if (state?.message) {
      const { message: _, ...rest } = state;
      navigate(location.pathname + location.search, { replace: true, state: Object.keys(rest).length ? rest : null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return message;
};

export const pdfFileName = (title: string | null | undefined, date = new Date()): string => {
  const twoDigits = (n: number) => String(n).padStart(2, '0');
  const day = `${date.getFullYear()}${twoDigits(date.getMonth() + 1)}${twoDigits(date.getDate())}`;
  const part = String(title ?? '')
    .toLocaleLowerCase('de')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80)
    .replace(/_+$/, '');
  return part ? `${day}_${part}` : day;
};

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const imageFileError = (file: File): string => {
  if (!IMAGE_TYPES.includes(file.type)) return i18n.t('files.notAnImage');
  if (file.size > MAX_PHOTO_BYTES) return i18n.t('files.tooLarge', { mb: MAX_PHOTO_BYTES / 1024 / 1024 });
  return '';
};

/** Text of a caught error (the API always throws Errors with a readable message). */
export const errorMessage = (err: unknown): string => (err instanceof Error ? err.message : String(err));
