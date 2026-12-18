import { motion } from 'framer-motion'
import { VIEWPORT_ONCE, fadeUp, stagger } from '../../styles/motion'

export function Reveal({ as = 'div', delay = 0, className, children, ...props }) {
  const Tag = motion[as]
  return (
    <Tag
      className={className}
      variants={fadeUp}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT_ONCE}
      transition={delay ? { delay } : undefined}
      {...props}
    >
      {children}
    </Tag>
  )
}

export function RevealGroup({ as = 'div', gap = 0.08, className, children, ...props }) {
  const Tag = motion[as]
  return (
    <Tag className={className} variants={stagger(gap)} initial="hidden" whileInView="show" viewport={VIEWPORT_ONCE} {...props}>
      {children}
    </Tag>
  )
}

export function RevealItem({ as = 'div', className, children, ...props }) {
  const Tag = motion[as]
  return (
    <Tag className={className} variants={fadeUp} {...props}>
      {children}
    </Tag>
  )
}
