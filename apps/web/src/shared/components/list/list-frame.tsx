import type { ReactNode } from 'react';

type ListFrameProps = {
  toolbar?: ReactNode;
  children: ReactNode;
};

/** The shared frame around list controls and their table or empty state. */
export function ListFrame({ toolbar, children }: ListFrameProps) {
  return (
    <div className="border bg-card">
      {toolbar && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-l-2 border-l-primary bg-primary/10 p-2">
          {toolbar}
        </div>
      )}
      {children}
    </div>
  );
}
