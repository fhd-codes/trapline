import type { SkinId } from '../../shared/api';

/** Token skins as amber glyphs (DESIGN.md: amber is "you"; skins change shape, not colour). */
const PATHS: Record<SkinId, string> = {
  lantern: 'M12 6a6 6 0 1 1 0 12a6 6 0 0 1 0-12z',
  candle: 'M10 10h4v12h-4zM12 1c2.5 3 3 5 0 8c-3-3-2.5-5 0-8z',
  torch: 'M10.5 12h3l1 10h-5zM12 1c3.5 3 4.5 6.5 0 10c-4.5-3.5-3.5-7 0-10z',
  firefly:
    'M12 10a4.5 4.5 0 1 1 0 9a4.5 4.5 0 0 1 0-9zM12 11C9 5 3 5 4 9.5c1 2.5 5 2.5 8 1.5zM12 11c3-6 9-6 8-1.5c-1 2.5-5 2.5-8 1.5z',
  moon: 'M15 2a10 10 0 1 0 7 16.5A8 8 0 0 1 15 2z',
  crown: 'M2 8l5 4l5-8l5 8l5-4l-2 11H4zM4 20h16v2H4z',
};

export const SkinIcon = ({
  skin,
  className = 'w-4 h-4',
  title,
}: {
  skin: SkinId;
  className?: string;
  title?: string;
}) => (
  <svg
    viewBox="0 0 24 24"
    className={`text-primary shrink-0 ${className}`}
    role={title ? 'img' : undefined}
    aria-hidden={title ? undefined : true}
    aria-label={title}
  >
    <path fill="currentColor" d={PATHS[skin]} />
  </svg>
);
