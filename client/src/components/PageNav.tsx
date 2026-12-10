import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import PaginationItem from '@mui/material/PaginationItem';
import StyledPageNav from './StyledPageNav.tsx';

type NavType = 'previous' | 'next' | 'first' | 'last';
const isNavType = (type: string): type is NavType => ['previous', 'next', 'first', 'last'].includes(type);

const PageNav = ({ page, pageCount }: { page: number; pageCount: number }) => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const pageLabel = (type: string) => (isNavType(type) ? t(`pageNav.${type}`) : '');
  if (pageCount < 2) return null;

  const pageLink = (n: number | null) => {
    const p = new URLSearchParams(searchParams);
    if (n && n > 1) p.set('page', String(n));
    else p.delete('page');
    const s = p.toString();
    return s ? `/?${s}` : '/';
  };

  return (
    <StyledPageNav
      variant='outlined'
      shape='rounded'
      color='primary'
      aria-label={t('pageNav.label')}
      page={page}
      count={pageCount}
      siblingCount={1}
      boundaryCount={1}
      getItemAriaLabel={(type, n) => (type === 'page' ? t('pageNav.page', { n }) : pageLabel(type))}
      renderItem={(item) =>
        item.type.endsWith('ellipsis') ? (
          <PaginationItem {...item} />
        ) : (
          <PaginationItem
            {...item}
            component={Link}
            to={pageLink(item.page)}
            slots={{ previous: ChevronLeft, next: ChevronRight }}
            title={item.type === 'page' ? undefined : pageLabel(item.type)}
          />
        )
      }
    />
  );
};

export default PageNav;
