import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUp } from 'lucide-react';
import StyledScrollToTop from './styled/StyledScrollToTop.tsx';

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
    <StyledScrollToTop
      visible={visible}
      color='primary'
      onClick={toTop}
      aria-label={t('common.toTop')}
      title={t('common.toTop')}
    >
      <ArrowUp aria-hidden='true' size={22} />
    </StyledScrollToTop>
  );
};

export default ScrollToTop;
