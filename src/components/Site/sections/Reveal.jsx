import { motion, useReducedMotion } from 'framer-motion'

const ease = [0.22, 1, 0.36, 1]

/** Fades + lifts its children into view once, as they enter the viewport. */
export function Reveal({ as = 'div', delay = 0, y = 28, children, ...props }) {
  const reduce = useReducedMotion()
  const Tag = motion[as]
  return (
    <Tag
      initial={reduce ? { opacity: 0 } : { opacity: 0, y, filter: 'blur(8px)' }}
      whileInView={reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.35 }}
      transition={{ duration: 0.9, delay, ease }}
      {...props}
    >
      {children}
    </Tag>
  )
}

/** Section scaffold: full-height chapter with a content panel on one side. */
export function Chapter({ id, side = 'left', className = '', children, label }) {
  return (
    <section id={id} className={`se-chapter se-chapter--${side} ${className}`} aria-label={label}>
      <div className="se-chapter__inner">{children}</div>
    </section>
  )
}
