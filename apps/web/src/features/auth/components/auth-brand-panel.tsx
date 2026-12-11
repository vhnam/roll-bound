import Image from 'next/image';

import { APP_NAME } from '#/shared/constants/app.constants';

const FRAMES = [1, 2, 3, 4, 5, 6];
const SPROCKETS_PER_FRAME = 6;

/** The left half of the auth pages on wide screens: what Rollbound is, with a film strip. */
export function AuthBrandPanel() {
  return (
    // Fixed palette steps, not theme tokens: the panel is dark in both themes.
    <aside className="hidden flex-col justify-between border-r border-stone-800 bg-stone-950 p-10 text-stone-50 lg:flex">
      <div className="flex items-center gap-3">
        <Image src="/logo.png" alt="" width={32} height={32} />
        <span className="font-heading text-base font-semibold tracking-wider uppercase">
          {APP_NAME}
        </span>
      </div>

      <div className="flex flex-col gap-6">
        <h2 className="max-w-md font-heading text-4xl/tight font-semibold text-balance">
          Every roll, from loading to the lab.
        </h2>
        <p className="max-w-md text-sm/relaxed text-stone-400">
          Log your rolls, cameras, lenses and film stocks, and follow each
          processing job until the scans are back.
        </p>
        <FilmStrip />
      </div>

      <p className="text-xs text-stone-500" aria-hidden="true">
        ISO 400 · 36 EXP
      </p>
    </aside>
  );
}

function Sprockets() {
  return (
    <div className="flex justify-between px-2">
      {Array.from(
        { length: SPROCKETS_PER_FRAME * FRAMES.length },
        (_, index) => (
          <span
            key={`sprocket-${index}`}
            className="h-2 w-3 rounded-[1px] bg-stone-950"
          />
        )
      )}
    </div>
  );
}

/** Decorative: frame numbers along the edge, the way film is printed. */
function FilmStrip() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-2 bg-stone-800 py-2 text-xs text-orange-400"
    >
      <Sprockets />
      <div className="flex gap-2 px-2">
        {FRAMES.map((frame) => (
          <div
            key={`frame-${frame}`}
            className="flex aspect-3/2 flex-1 items-end bg-stone-900 p-1"
          >
            {frame}
          </div>
        ))}
      </div>
      <Sprockets />
    </div>
  );
}
