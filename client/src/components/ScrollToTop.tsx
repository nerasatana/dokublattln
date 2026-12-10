import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUp } from 'lucide-react';
import IconButton from '@mui/material/IconButton';

/** Round "back to top" button; shows up after scrolling down more than one screen height. */
const ScrollToTop = () => {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => setVisible(window.scrollY > window.innerHeight);
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const toTop = () => {
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
    // Keyboard and screen reader users continue at the page title
    const title = document.querySelector<HTMLElement>('main h1');
    if (title) {
      title.setAttribute('tabindex', '-1');
      title.focus({ preventScroll: true });
    }
  };

  return (
    <IconButton
      className={visible ? 'scroll-top scroll-top-visible' : 'scroll-top'}
      onClick={toTop}
      aria-label={t('common.toTop')}
      title={t('common.toTop')}
    >
      <ArrowUp aria-hidden='true' size={22} />
    </IconButton>
  );
};

export default ScrollToTop;
