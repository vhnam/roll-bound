import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type DrawingName =
  | 'moments-captured'
  | 'photographer'
  | 'photo-album'
  | 'landscape-photographer';

// unDraw's cool inks, swapped for warm palette steps. Skin tones stay.
const INKS: Record<string, string> = {
  '#6c63ff': 'var(--primary)',
  '#ff6584': 'var(--color-amber-600)',
  '#090814': 'var(--color-stone-900)',
  '#2f2e41': 'var(--color-stone-800)',
  '#3f3d56': 'var(--color-stone-700)',
  '#cacaca': 'var(--color-stone-300)',
  '#ccc': 'var(--color-stone-300)',
  '#e6e6e6': 'var(--color-stone-200)',
  '#f2f2f2': 'var(--color-stone-200)',
};

// Inlined, not an <img>: only inline SVG can take its colors from the theme.
function readDrawing(name: DrawingName) {
  const file = join(process.cwd(), 'public', 'illustrations', `${name}.svg`);
  return readFileSync(file, 'utf8')
    .replace(/^[\s\S]*?(?=<svg)/, '')
    .replaceAll(
      /#[0-9a-f]{3,6}\b/gi,
      (color) => INKS[color.toLowerCase()] ?? color
    );
}

export function Drawing({ name }: { name: DrawingName }) {
  return (
    <div
      aria-hidden
      className="aspect-4/3 w-full [&>svg]:size-full"
      // Trusted: a committed file, read at build time.
      dangerouslySetInnerHTML={{ __html: readDrawing(name) }}
    />
  );
}
