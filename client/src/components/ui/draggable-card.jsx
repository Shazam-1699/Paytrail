import React, { forwardRef, useImperativeHandle, useRef, useState, useEffect } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useAnimationControls,
} from 'framer-motion';

import { cn } from '@/lib/cn';

/**
 * A card that tilts toward the cursor and can be thrown around the page.
 *
 * Adapted from a TypeScript original:
 *  - imports framer-motion rather than the "motion/react" alias, since this
 *    project already ships framer-motion and installing both would bundle two
 *    copies of the same animation runtime
 *  - the hand-rolled throw was removed: it called animate() on plain numbers
 *    with no onUpdate, so it moved nothing. Framer's own dragMomentum already
 *    does the job, and dragTransition makes the feel tunable.
 *  - drag position is held in motion values this component owns, so a parent
 *    can spring the card back to where it started via the exposed reset().
 */
const springConfig = {
  stiffness: 100,
  damping: 20,
  mass: 0.5,
};

const returnTransition = {
  type: 'spring',
  stiffness: 140,
  damping: 20,
  mass: 0.7,
};

export const DraggableCardBody = forwardRef(function DraggableCardBody(
  { className, children, onDragEnd },
  ref,
) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Owned rather than left to framer's internals, so reset() has something to
  // animate back to zero.
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const cardRef = useRef(null);
  const controls = useAnimationControls();
  const [constraints, setConstraints] = useState({ top: 0, left: 0, right: 0, bottom: 0 });

  const rotateX = useSpring(useTransform(mouseY, [-300, 300], [25, -25]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-300, 300], [-25, 25]), springConfig);
  const glareOpacity = useSpring(
    useTransform(mouseX, [-300, 0, 300], [0.18, 0, 0.18]),
    springConfig,
  );

  // A card can be dragged roughly half a viewport in any direction from where
  // it started, recalculated on resize so the bounds follow the window.
  useEffect(() => {
    const updateConstraints = () =>
      setConstraints({
        top: -window.innerHeight / 2,
        left: -window.innerWidth / 2,
        right: window.innerWidth / 2,
        bottom: window.innerHeight / 2,
      });

    updateConstraints();
    window.addEventListener('resize', updateConstraints);
    return () => window.removeEventListener('resize', updateConstraints);
  }, []);

  useImperativeHandle(ref, () => ({
    /** Springs the card back to its starting position and flat rotation. */
    reset() {
      animate(x, 0, returnTransition);
      animate(y, 0, returnTransition);
      mouseX.set(0);
      mouseY.set(0);
      controls.start({ rotateX: 0, rotateY: 0, transition: returnTransition });
    },
    /** True once the card has been moved away from where it started. */
    isMoved() {
      return Math.abs(x.get()) > 1 || Math.abs(y.get()) > 1;
    },
  }));

  const handleMouseMove = (event) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set(event.clientX - (rect.left + rect.width / 2));
    mouseY.set(event.clientY - (rect.top + rect.height / 2));
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      drag
      dragConstraints={constraints}
      dragElastic={0.35}
      dragTransition={{ power: 0.25, timeConstant: 320, bounceStiffness: 120, bounceDamping: 18 }}
      onDragStart={() => {
        document.body.style.cursor = 'grabbing';
      }}
      onDragEnd={(event, info) => {
        document.body.style.cursor = 'default';
        // Settle the tilt back to flat once the card is released.
        controls.start({ rotateX: 0, rotateY: 0, transition: { type: 'spring', ...springConfig } });
        onDragEnd?.(event, info);
      }}
      style={{ x, y, rotateX, rotateY, willChange: 'transform' }}
      animate={controls}
      whileHover={{ scale: 1.02 }}
      whileDrag={{ scale: 1.04 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn(
        'relative w-80 cursor-grab overflow-hidden rounded-card p-6 shadow-2xl transform-3d active:cursor-grabbing',
        className,
      )}
    >
      {children}
      <motion.div
        style={{ opacity: glareOpacity }}
        className="pointer-events-none absolute inset-0 bg-white select-none"
      />
    </motion.div>
  );
});

export const DraggableCardContainer = ({ className, children }) => (
  <div className={cn('[perspective:3000px]', className)}>{children}</div>
);
