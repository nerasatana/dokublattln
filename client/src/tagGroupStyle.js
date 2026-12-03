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

export const groupStyle = (icon) => GROUP_ICONS[icon] ?? GROUP_ICONS.tag;
