// Centralized iOS-inspired spring & easing presets tuned for crisp 60fps with zero wobble/jitter

export const springs = {
  snappy: { type: 'spring', stiffness: 460, damping: 38, mass: 0.72 },
  pill: { type: 'spring', stiffness: 440, damping: 36, mass: 0.8 },
  sheet: { type: 'spring', stiffness: 380, damping: 38, mass: 0.85 },
  pop: { type: 'spring', stiffness: 400, damping: 34, mass: 0.8 },
  page: { type: 'spring', stiffness: 360, damping: 38, mass: 0.85 }
};

export const easings = {
  ios: [0.22, 1, 0.36, 1],
  exit: [0.4, 0, 1, 1]
};

export const backdropTransition = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.18, ease: easings.ios } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: easings.exit } }
};

export const sheetTransition = {
  initial: { y: '100%' },
  animate: { y: 0, transition: springs.sheet },
  exit: { y: '100%', transition: { duration: 0.2, ease: easings.exit } }
};

export const dialogTransition = {
  initial: { scale: 0.94, opacity: 0, y: 12 },
  animate: { scale: 1, opacity: 1, y: 0, transition: springs.pop },
  exit: { scale: 0.95, opacity: 0, y: 8, transition: { duration: 0.14, ease: easings.exit } }
};

export const pageVariants = {
  initial: (direction = 1) => ({
    opacity: 0,
    x: direction > 0 ? 12 : -12
  }),
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.2, ease: easings.ios }
  },
  exit: (direction = 1) => ({
    opacity: 0,
    x: direction > 0 ? -10 : 10,
    transition: { duration: 0.13, ease: easings.exit }
  })
};
