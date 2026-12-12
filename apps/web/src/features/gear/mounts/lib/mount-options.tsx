import { mountExcerpt } from '#/features/gear/mounts/lib/mount-excerpt';
import type { Mount } from '#/features/gear/mounts/queries';

import type { SearchOption } from '#/shared/components/form/search-select-field';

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
      const excerpt = mountExcerpt(mount.description);
      return {
        value: mount.id,
        label: mount.name,
        detail: excerpt,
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
