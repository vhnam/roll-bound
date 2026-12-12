import type { ReactNode } from 'react';

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';

type EmptyListProps = {
  /** The list's icon. */
  icon: ReactNode;
  title: string;
  description: string;
};

/** First use: nothing in the list yet, shown inside the list frame. */
export function EmptyList({ icon, title, description }: EmptyListProps) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
