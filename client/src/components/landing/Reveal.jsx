import { motion } from 'framer-motion';

const EASE = [0.16, 1, 0.3, 1];

/**
 * Fade + slide-up as the element enters the viewport. `index` staggers a group
 * so cards cascade in rather than popping together.
 */
export function Reveal({ children, index = 0, y = 24, className, as = 'div' }) {
  const Component = motion[as] ?? motion.div;

  return (
    <Component
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.6, delay: index * 0.09, ease: EASE }}
      className={className}
    >
      {children}
    </Component>
  );
}
