// Icons and colours of the tag groups from tag-groups.yaml
import {
  Building,
  CalendarDays,
  FileText,
  FlaskConical,
  Pill,
  ReceiptText,
  ShieldCheck,
  Stethoscope,
  Syringe,
  Tag,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import i18n from './i18n.ts';
import type { TagGroup } from '#shared/types.ts';

interface GroupStyle {
  Icon: LucideIcon;
  tone: string;
}

const DEFAULT_STYLE: GroupStyle = { Icon: Tag, tone: 'tone-gray' };
const GROUP_ICONS: Record<string, GroupStyle> = {
  receipt: { Icon: ReceiptText, tone: 'tone-orange' },
  flask: { Icon: FlaskConical, tone: 'tone-violet' },
  syringe: { Icon: Syringe, tone: 'tone-green' },
  pill: { Icon: Pill, tone: 'tone-red' },
  stethoscope: { Icon: Stethoscope, tone: 'tone-blue' },
  building: { Icon: Building, tone: 'tone-orange' },
  file: { Icon: FileText, tone: 'tone-violet' },
  wrench: { Icon: Wrench, tone: 'tone-blue' },
  calendar: { Icon: CalendarDays, tone: 'tone-green' },
  users: { Icon: Users, tone: 'tone-blue' },
  shield: { Icon: ShieldCheck, tone: 'tone-green' },
  tag: DEFAULT_STYLE,
};

/** { Icon, tone } of a group icon (its name: t(`icons.${key}`)); unknown icons look like "tag". */
export const groupStyle = (icon: string): GroupStyle => GROUP_ICONS[icon] ?? DEFAULT_STYLE;

/** Display name of a group: the one for tags without a group follows the language. */
export const groupLabel = (group: Pick<TagGroup, 'name' | 'isOther'>): string =>
  group.isOther ? i18n.t('tags.otherGroup') : group.name;
