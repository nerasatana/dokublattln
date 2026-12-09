import { useEffect, useSyncExternalStore } from 'react';
import {
  BookOpen,
  Building,
  Calendar,
  ClipboardList,
  Droplets,
  Euro,
  FileText,
  Folder,
  HeartPulse,
  KeyRound,
  Laptop,
  Lightbulb,
  ListChecks,
  Package,
  Phone,
  Pill,
  ShieldCheck,
  Siren,
  Stethoscope,
  Syringe,
  Thermometer,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';
import { Box } from '@mui/material';
import { loadCategories } from './api.js';

// Keys as in CATEGORY_ICONS (shared/categories.js)
export const CATEGORY_ICON_COMPONENTS = {
  folder: Folder,
  'list-checks': ListChecks,
  wrench: Wrench,
  droplets: Droplets,
  siren: Siren,
  phone: Phone,
  'file-text': FileText,
  'clipboard-list': ClipboardList,
  'shield-check': ShieldCheck,
  'heart-pulse': HeartPulse,
  pill: Pill,
  stethoscope: Stethoscope,
  syringe: Syringe,
  thermometer: Thermometer,
  building: Building,
  users: Users,
  calendar: Calendar,
  package: Package,
  truck: Truck,
  laptop: Laptop,
  'key-round': KeyRound,
  'book-open': BookOpen,
  lightbulb: Lightbulb,
  euro: Euro,
};

// Names for screen readers in the icon choice
export const CATEGORY_ICON_LABELS = {
  folder: 'Ordner',
  'list-checks': 'Checkliste',
  wrench: 'Werkzeug',
  droplets: 'Tropfen',
  siren: 'Sirene',
  phone: 'Telefon',
  'file-text': 'Dokument',
  'clipboard-list': 'Klemmbrett',
  'shield-check': 'Schild',
  'heart-pulse': 'Herzschlag',
  pill: 'Tablette',
  stethoscope: 'Stethoskop',
  syringe: 'Spritze',
  thermometer: 'Thermometer',
  building: 'Gebäude',
  users: 'Personen',
  calendar: 'Kalender',
  package: 'Paket',
  truck: 'Lieferwagen',
  laptop: 'Laptop',
  'key-round': 'Schlüssel',
  'book-open': 'Buch',
  lightbulb: 'Glühbirne',
  euro: 'Euro',
};

export const CATEGORY_TONE_LABELS = {
  blue: 'Blau',
  violet: 'Violett',
  green: 'Grün',
  red: 'Rot',
  orange: 'Orange',
  gray: 'Grau',
};

// The categories are loaded once and shared by every component; reloadCategories() after changes.
let state = { list: [], loaded: false };
let pending = null;
const listeners = new Set();

/** Takes a fresh list, e.g. the answer of a change. */
export function setCategories(list) {
  state = { list, loaded: true };
  listeners.forEach((notify) => notify());
}

export function reloadCategories() {
  pending = loadCategories()
    .then((list) => {
      setCategories(list);
      return list;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

function subscribe(notify) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

/** { name, icon, tone, isDefault, count }[], alphabetical; empty until loaded. */
export function useCategories() {
  const current = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    if (!state.loaded && !pending) reloadCategories().catch(() => {});
  }, []);
  return current.list;
}

export function categoryStyle(name, list = state.list) {
  const found = list.find((c) => c.name === name);
  return {
    Icon: CATEGORY_ICON_COMPONENTS[found?.icon] ?? Folder,
    tone: `tone-${found?.tone ?? 'gray'}`,
  };
}

export function CategoryLabel({ name }) {
  const { Icon, tone } = categoryStyle(name, useCategories());
  return (
    <Box component="span" className={`category-label ${tone}`}>
      <Icon aria-hidden="true" size={14} strokeWidth={2.25} />
      {name}
    </Box>
  );
}
