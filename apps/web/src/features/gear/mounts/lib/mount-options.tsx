import type { Mount } from '#/features/gear/mounts/queries';

import type { SearchOption } from '#/shared/components/form/search-select-field';
import {
  markdownExcerpt,
  markdownPlainText,
} from '#/shared/lib/markdown-excerpt';

/**
 * The choices of a mount picker: every mount by name, each with the start of its
 * description (also searched), and Unknown mount last.
 */
export function mountOptions(
  mounts: Mount[],
  unknownValue: string
): SearchOption[] {
  return [
    ...mounts.map((mount) => {
      const excerpt = markdownExcerpt(mount.description);
      return {
        value: mount.id,
        label: mount.name,
        // Searched in full; only the excerpt is shown.
        detail: markdownPlainText(mount.description),
        content: (
          <>
            <span className="font-mono">{mount.name}</span>
            {excerpt && (
              <span className="ml-auto truncate pl-4 text-muted-foreground">
                {excerpt}
              </span>
            )}
          </>
        ),
      };
    }),
    {
      value: unknownValue,
      label: 'Unknown mount',
      pinned: true,
      content: (
        <>
          Unknown mount
          <span className="ml-auto pl-4 text-muted-foreground">Not listed</span>
        </>
      ),
    },
  ];
}
