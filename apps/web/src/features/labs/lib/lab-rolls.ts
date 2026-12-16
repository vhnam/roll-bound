import type { FilmRoll } from '@roll-bound/contracts';

/** The rolls that name the lab for development or scanning, newest first. */
export function rollsAtLab(rolls: FilmRoll[], labId: string) {
  return rolls
    .flatMap((roll) => {
      const developed = roll.developmentLabId === labId;
      const scanned = roll.scans.some((scan) => scan.labId === labId);
      if (!developed && !scanned) return [];
      const role =
        developed && scanned
          ? 'Developed and scanned'
          : developed
            ? 'Developed'
            : 'Scanned';
      return [{ roll, role }];
    })
    .sort((left, right) =>
      right.roll.createdAt.localeCompare(left.roll.createdAt)
    );
}
