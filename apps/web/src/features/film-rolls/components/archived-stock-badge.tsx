import Link from 'next/link';

import { Badge } from '@roll-bound/ui/components/badge';

export function ArchivedStockBadge({
  stock,
  className,
}: {
  stock: { id: string; status: string };
  className?: string;
}) {
  if (stock.status !== 'archived') return null;
  return (
    <Link href={`/film/stocks/${stock.id}`}>
      <Badge variant="outline" className={className}>
        Stock archived
      </Badge>
    </Link>
  );
}
