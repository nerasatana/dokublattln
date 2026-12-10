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
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { loadCategories } from './api.ts';
import type { CategoryWithCount } from '#shared/types.ts';
import StyledCategoryLabel from './StyledCategoryLabel.tsx';

// Keys as in CATEGORY_ICONS (shared/categories.ts)
export const CATEGORY_ICON_COMPONENTS: Record<string, LucideIcon> = {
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

// The categories are loaded once and shared by every component; reloadCategories() after changes.
let state: { list: CategoryWithCount[]; loaded: boolean } = { list: [], loaded: false };
let pending: Promise<CategoryWithCount[]> | null = null;
const listeners = new Set<() => void>();

export const setCategories = (list: CategoryWithCount[]) => {
  state = { list, loaded: true };
  listeners.forEach((notify) => notify());
};

export const reloadCategories = (): Promise<CategoryWithCount[]> => {
  pending = loadCategories()
    .then((list) => {
      setCategories(list);
      return list;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
};

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

/** { name, icon, tone, isDefault, count }[], alphabetical; empty until loaded. */
export const useCategories = () => {
  const current = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    if (!state.loaded && !pending) reloadCategories().catch(() => {});
  }, []);
  return current.list;
};

export const categoryStyle = (
  name: string,
  list: CategoryWithCount[] = state.list,
): { Icon: LucideIcon; tone: string } => {
  const found = list.find((c) => c.name === name);
  return {
    Icon: (found && CATEGORY_ICON_COMPONENTS[found.icon]) ?? Folder,
    tone: `tone-${found?.tone ?? 'gray'}`,
  };
};

export const CategoryLabel = ({ name, to }: { name: string; to?: string }) => {
  const { Icon, tone } = categoryStyle(name, useCategories());
  const props = {
    size: 'small' as const,
    className: tone,
    icon: <Icon aria-hidden='true' size={14} strokeWidth={2.25} />,
    label: name,
  };
  return to ? (
    <StyledCategoryLabel {...props} component={Link} to={to} clickable />
  ) : (
    <StyledCategoryLabel {...props} />
  );
};
