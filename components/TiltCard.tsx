"use client";

import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";

type Props = { children: React.ReactNode; className?: string; max?: number };

/**
 * Tilts its children in 3D toward the mouse, with a soft light that follows the cursor.
 * Mouse only: touch devices and visitors who prefer reduced motion see a flat card.
 */
export function TiltCard({ children, className, max = 7 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spring = { stiffness: 160, damping: 18, mass: 0.4 };
  const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), spring);
  const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), spring);
  const glareX = useTransform(px, (v) => `${v * 100}%`);
  const glareY = useTransform(py, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(255,255,255,0.35), transparent 55%)`;
  const glareOpacity = useSpring(0, spring);

  // Same markup either way (keeps server and client HTML identical); reduced motion just never tilts.
  const onMove = (e: React.PointerEvent) => {
    if (reduced || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
    glareOpacity.set(1);
  };
  const onLeave = () => {
    px.set(0.5);
    py.set(0.5);
    glareOpacity.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ rotateX, rotateY, transformPerspective: 900, transformStyle: "preserve-3d" }}
      className={`relative ${className ?? ""}`}
    >
      {children}
      <motion.div
        aria-hidden="true"
        className="arch pointer-events-none absolute inset-0 mix-blend-soft-light"
        style={{ background: glare, opacity: glareOpacity }}
      />
    </motion.div>
  );
}
