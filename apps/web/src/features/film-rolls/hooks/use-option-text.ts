import { useTranslations } from 'next-intl';

import type { CameraOptionText } from '#/features/film-rolls/lib/camera-options';
import type { LensOptionText } from '#/features/film-rolls/lib/lens-options';

/** The notes beside camera and lens choices, in the person's language. */
export function useOptionText(): {
  camera: CameraOptionText;
  lens: LensOptionText;
} {
  const translate = useTranslations('filmRolls.options');
  return {
    camera: {
      incompatible: translate('incompatible'),
      previouslyOwned: translate('previouslyOwned'),
      hasLoaded: (title) => translate('hasLoaded', { title }),
      withNote: (name, note) => translate('withNote', { name, note }),
    },
    lens: { sameMount: (name) => translate('sameMount', { name }) },
  };
}
