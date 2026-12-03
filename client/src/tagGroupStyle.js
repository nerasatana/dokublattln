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
  receipt: { Icon: ReceiptText, tone: 'tone-orange', label: 'Beleg' },
  flask: { Icon: FlaskConical, tone: 'tone-violet', label: 'Kolben' },
  syringe: { Icon: Syringe, tone: 'tone-green', label: 'Spritze' },
  pill: { Icon: Pill, tone: 'tone-red', label: 'Tablette' },
  stethoscope: { Icon: Stethoscope, tone: 'tone-blue', label: 'Stethoskop' },
  building: { Icon: Building, tone: 'tone-orange', label: 'Gebäude' },
  file: { Icon: FileText, tone: 'tone-violet', label: 'Dokument' },
  wrench: { Icon: Wrench, tone: 'tone-blue', label: 'Werkzeug' },
  calendar: { Icon: CalendarDays, tone: 'tone-green', label: 'Kalender' },
  users: { Icon: Users, tone: 'tone-blue', label: 'Personen' },
  shield: { Icon: ShieldCheck, tone: 'tone-green', label: 'Schild' },
  tag: { Icon: Tag, tone: 'tone-gray', label: 'Etikett' },
};

/** { Icon, tone, label } of a group icon; unknown icons look like "tag". */
export const groupStyle = (icon) => GROUP_ICONS[icon] ?? GROUP_ICONS.tag;
