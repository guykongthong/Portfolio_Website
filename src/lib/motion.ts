// Shared motion values. Ease arrays must be fixed-length tuples or framer-motion's
// Easing type rejects them (see CLAUDE.md, Motion).

export type Bezier = [number, number, number, number];

/** house curve, used by Reveal, Hero and the accordion */
export const EASE: Bezier = [0.22, 1, 0.36, 1];
/** softer settle for the media stage swaps */
export const EASE_SOFT: Bezier = [0.32, 0.72, 0, 1];
/** gentle start and finish, used for the accordion height */
export const EASE_IN_OUT: Bezier = [0.45, 0, 0.2, 1];

// seconds
export const DUR = {
  expand: 0.6, // accordion height, opening
  expandFade: 0.4, // accordion content fade, opening
  expandFadeDelay: 0.08,
  collapse: 0.4, // accordion height, closing
  collapseFade: 0.2,
  stageIn: 0.5,
  swapIn: 0.45,
  swapOut: 0.25,
  backdrop: 0.7,
  stagger: 0.05,
  staggerDelay: 0.12,
} as const;

// swipe thresholds for the media stage
export const SWIPE_OFFSET = 80; // px
export const SWIPE_VELOCITY = 500; // px/s
