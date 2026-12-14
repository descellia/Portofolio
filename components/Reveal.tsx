"use client";

import { motion, type HTMLMotionProps } from "framer-motion";

type Props = HTMLMotionProps<"div"> & { delay?: number; y?: number; tilt?: number };

/**
 * Brings its children into view once, when scrolled into the viewport:
 * they rise and swing upright from a slight backward 3D tilt.
 * MotionConfig (reducedMotion="user") turns the movement off for visitors who prefer less motion.
 */
export function Reveal({ children, delay = 0, y = 36, tilt = 14, style, ...rest }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y, rotateX: tilt, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformPerspective: 1100, transformOrigin: "50% 100%", ...style }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
