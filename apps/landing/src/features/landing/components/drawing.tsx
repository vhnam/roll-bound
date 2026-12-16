import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

type DrawingName =
  | 'moments-captured'
  | 'photographer'
  | 'photo-album'
  | 'landscape-photographer';

// Inlined, not an <img>: only inline SVG can take the accent from the theme.
function readDrawing(name: DrawingName) {
  const file = join(process.cwd(), 'drawings', `${name}.svg`);
  if (!existsSync(file)) return;
  return readFileSync(file, 'utf8')
    .replace(/^[\s\S]*?(?=<svg)/, '')
    .replaceAll(/#6c63ff/gi, 'var(--primary)');
}

export function Drawing({ name }: { name: DrawingName }) {
  const svg = readDrawing(name);

  // shortcut: a drawing not yet downloaded leaves an empty frame; fail the build once all are committed.
  if (!svg) return <div aria-hidden className="aspect-4/3 w-full" />;

  return (
    <div
      aria-hidden
      className="w-full [&>svg]:h-auto [&>svg]:w-full"
      // Trusted: a committed file, read at build time.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
