import { useRef, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * Pulls its child toward the cursor with a spring, then releases on leave.
 * Reserved for a handful of marketing CTAs — inside the app it would add
 * friction to buttons people click repeatedly.
 */
export function MagneticButton({ children, strength = 0.4, className }) {
  const ref = useRef(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const handleMouseMove = (event) => {
    const { clientX, clientY } = event;
    const { height, width, left, top } = ref.current.getBoundingClientRect();
    const middleX = clientX - (left + width / 2);
    const middleY = clientY - (top + height / 2);
    setPosition({ x: middleX * strength, y: middleY * strength });
  };

  const reset = () => setPosition({ x: 0, y: 0 });

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={reset}
      animate={{ x: position.x, y: position.y }}
      transition={{ type: 'spring', stiffness: 150, damping: 15, mass: 0.1 }}
      style={{ display: 'inline-block' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
