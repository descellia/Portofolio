"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

type Props = { children: React.ReactNode; className?: string; speed?: number };

/**
 * Moves its children a little against the scroll so layers appear at different depths.
 * Positive speed drifts down (feels farther away), negative drifts up (feels closer).
 * Static when the visitor prefers reduced motion.
 */
export function Depth({ children, className, speed = 1 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, (v) => (reduced ? 0 : (v - 0.5) * 56 * speed));

  // Same markup either way (keeps server and client HTML identical); reduced motion just stays still.
  return (
    <motion.div ref={ref} className={className} style={{ y }}>
      {children}
    </motion.div>
  );
}
