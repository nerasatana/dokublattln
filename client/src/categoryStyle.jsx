import { Droplets, Folder, ListChecks, Phone, Siren, Wrench } from 'lucide-react';

// Tone as a CSS class (.tone-blue, …) so light/dark is handled in styles.css.
const STYLES = {
  Gerät: { Icon: Wrench, tone: 'tone-blue' },
  Ablauf: { Icon: ListChecks, tone: 'tone-violet' },
  Hygiene: { Icon: Droplets, tone: 'tone-green' },
  Notfall: { Icon: Siren, tone: 'tone-red' },
  Kontakt: { Icon: Phone, tone: 'tone-orange' },
  Sonstiges: { Icon: Folder, tone: 'tone-gray' },
};

export function categoryStyle(name) {
  return STYLES[name] ?? STYLES.Sonstiges;
}

export function CategoryLabel({ name }) {
  const { Icon, tone } = categoryStyle(name);
  return (
    <span className={`category-label ${tone}`}>
      <Icon aria-hidden="true" size={14} strokeWidth={2.25} />
      {name}
    </span>
  );
}
