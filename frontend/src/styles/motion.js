export const EASE = [0.22, 1, 0.36, 1]

export const DURATION = {
  fast: 0.15,
  base: 0.25,
  slow: 0.4,
  reveal: 0.5,
}

export const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: DURATION.reveal, ease: EASE } },
}

export const pageLoad = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: DURATION.slow, ease: EASE } },
}

export const stagger = (gap = 0.08, delay = 0) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
})

export const VIEWPORT_ONCE = { once: true, amount: 0.2, margin: '0px 0px -40px 0px' }

export const PRESS = { scale: 0.98 }
export const HOVER_LIFT = { y: -2 }
