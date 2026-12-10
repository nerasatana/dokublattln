import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Pagination from '@mui/material/Pagination';
import PaginationItem from '@mui/material/PaginationItem';

export default function PageNav({ page, pageCount }) {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const pageLabel = (type) => t(`pageNav.${type}`);
  if (pageCount < 2) return null;

  const pageLink = (n) => {
    const p = new URLSearchParams(searchParams);
    if (n > 1) p.set('page', String(n));
    else p.delete('page');
    const s = p.toString();
    return s ? `/?${s}` : '/';
  };

  return (
    <Pagination
      className="page-nav"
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
}
