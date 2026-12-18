import dynamic from 'next/dynamic';

import { Skeleton } from '@roll-bound/ui/components/skeleton';

/** RichTextView in its own chunk: Tiptap is large and most pages do not show notes. */
export const LazyRichTextView = dynamic(
  () =>
    import('@roll-bound/ui/composed/rich-text-editor').then(
      (module) => module.RichTextView
    ),
  { loading: () => <Skeleton className="h-4 w-1/2" /> }
);
