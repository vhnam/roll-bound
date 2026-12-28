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
  unknownValue: string,
  // The translated words of the last choice.
  text = { unknown: 'Unknown mount', notListed: 'Not listed' }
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
          <span className="flex w-full items-baseline">
            <span className="font-mono">{mount.name}</span>
            {excerpt && (
              <span className="ml-auto truncate pl-4 text-muted-foreground">
                {excerpt}
              </span>
            )}
          </span>
        ),
      };
    }),
    {
      value: unknownValue,
      label: text.unknown,
      pinned: true,
      content: (
        <span className="flex w-full items-baseline">
          {text.unknown}
          <span className="ml-auto pl-4 text-muted-foreground">
            {text.notListed}
          </span>
        </span>
      ),
    },
  ];
}
