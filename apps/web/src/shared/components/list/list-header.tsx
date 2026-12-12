import type { ReactNode, Ref } from 'react';

type ListHeaderProps = {
  title: string;
  /** For a list that moves focus to its heading. */
  headingRef?: Ref<HTMLHeadingElement>;
  /** The add action. */
  children?: ReactNode;
};

/** The title and the add action of a list screen. Sticky, as the header of an add or edit screen is. */
export function ListHeader({ title, headingRef, children }: ListHeaderProps) {
  return (
    <div className="sticky top-0 z-10 flex h-12 shrink-0 items-center justify-between gap-4 border-b bg-background px-6">
      <h1
        ref={headingRef}
        tabIndex={headingRef ? -1 : undefined}
        className="font-heading text-lg"
      >
        {title}
      </h1>
      {children}
    </div>
  );
}
