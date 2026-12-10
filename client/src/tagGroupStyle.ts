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
} from 'lucide-react';
import i18n from './i18n.ts';

const GROUP_ICONS = {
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
  tag: { Icon: Tag, tone: 'tone-gray' },
};

/** { Icon, tone } of a group icon (its name: t(`icons.${key}`)); unknown icons look like "tag". */
export const groupStyle = (icon) => GROUP_ICONS[icon] ?? GROUP_ICONS.tag;

/** Display name of a group: the one for tags without a group follows the language. */
export const groupLabel = (group) => (group.isOther ? i18n.t('tags.otherGroup') : group.name);
