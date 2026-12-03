import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Pagination from '@mui/material/Pagination';
import PaginationItem from '@mui/material/PaginationItem';

const PAGE_LABELS = { previous: 'Vorherige Seite', next: 'Nächste Seite', first: 'Erste Seite', last: 'Letzte Seite' };

export default function PageNav({ page, pageCount }) {
  const [searchParams] = useSearchParams();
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
      aria-label="Seiten der Einträge"
      page={page}
      count={pageCount}
      siblingCount={1}
      boundaryCount={1}
      getItemAriaLabel={(type, n) => (type === 'page' ? `Seite ${n}` : PAGE_LABELS[type])}
      renderItem={(item) =>
        item.type.endsWith('ellipsis') ? (
          <PaginationItem {...item} />
        ) : (
          <PaginationItem
            {...item}
            component={Link}
            to={pageLink(item.page)}
            slots={{ previous: ChevronLeft, next: ChevronRight }}
            title={item.type === 'page' ? undefined : PAGE_LABELS[item.type]}
          />
        )
      }
    />
  );
}
