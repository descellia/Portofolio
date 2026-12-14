"use client";

import Image from "next/image";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import dynamic from "next/dynamic";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { profile } from "@/lib/content";
import { Icon, RingBadge, TideLines } from "./Decor";

const ease = [0.22, 1, 0.36, 1] as const;

const OceanWaves = dynamic(() => import("./OceanWaves"), { ssr: false });

// The 3D waves only load on wider screens; on phones the portrait covers that area.
const wideQuery = "(min-width: 768px)";
const subscribeWide = (cb: () => void) => {
  const mq = window.matchMedia(wideQuery);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const useIsWide = () =>
  useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(wideQuery).matches,
    () => false,
  );

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const wide = useIsWide();
  const reduced = useReducedMotion();

  // Portrait floats in 3D: the whole stack tilts toward the mouse, layers sit at different depths
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const tiltSpring = { stiffness: 70, damping: 16, mass: 0.6 };
  const tiltY = useSpring(useTransform(mx, [-0.5, 0.5], [-11, 11]), tiltSpring);
  const tiltX = useSpring(useTransform(my, [-0.5, 0.5], [8, -8]), tiltSpring);
  useEffect(() => {
    if (reduced) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mx.set(e.clientX / window.innerWidth - 0.5);
      my.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced, mx, my]);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const photoY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const lineY = useTransform(scrollYProgress, [0, 1], [0, -40]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, 30]);
  const waveY = useTransform(scrollYProgress, [0, 1], [0, 110]);

  return (
    <section ref={ref} id="top" className="paper-grain relative overflow-hidden bg-paper pt-28 sm:pt-32 lg:pt-36">
      {/* sage wash behind the photo */}
      <div className="pointer-events-none absolute -right-40 top-0 h-[120%] w-[70%] rounded-full bg-mist/70 blur-3xl" aria-hidden="true" />

      {/* 3D ocean surface, farthest layer */}
      {wide && (
      <motion.div style={{ y: waveY }} className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] [mask-image:linear-gradient(to_bottom,transparent,black_55%)]" aria-hidden="true">
        <OceanWaves className="h-full w-full" />
      </motion.div>
      )}

      <div className="container-x relative grid items-center gap-14 pb-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10 lg:pb-28">
        <motion.div style={{ y: textY }} className="relative z-10">
          <h1 className="display text-[clamp(3.5rem,9vw,7rem)]">
            <motion.span className="block text-sea" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease, delay: 0.1 }}>
              {profile.firstName}
            </motion.span>
            <motion.span className="block pl-[0.04em] text-sand" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease, delay: 0.25 }}>
              {profile.lastName}
            </motion.span>
          </h1>

          <motion.p className="mt-7 max-w-xl text-[0.98rem] font-medium leading-[1.9] tracking-wide text-sea" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.5 }}>
            {profile.tagline.split("|").map((part, i, all) => (
              <span key={part}>
                <span className="whitespace-nowrap">{part.trim()}</span>
                {i < all.length - 1 && (
                  <>
                    <span className="mx-2.5 text-sand-300" aria-hidden="true">
                      |
                    </span>{" "}
                  </>
                )}
              </span>
            ))}
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease, delay: 0.65 }}>
            <p className="mt-6 max-w-xl text-[1.05rem] leading-[1.85] text-muted">{profile.intro}</p>

            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#projects" className="btn-primary group">
                View my work
                <Icon.Arrow className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>
              <a href={profile.cv} download className="btn-ghost">
                <Icon.Download className="h-4 w-4" />
                Download CV
              </a>
            </div>
          </motion.div>
        </motion.div>

        {/* Portrait */}
        <motion.div
          className="relative mx-auto w-full max-w-[26rem] lg:max-w-none"
          style={{ rotateX: tiltX, rotateY: tiltY, transformPerspective: 1200, transformStyle: "preserve-3d" }}
        >
          <motion.div
            style={{ y: photoY, transformStyle: "preserve-3d" }}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.3, ease, delay: 0.2 }}
            className="relative"
          >
            <div className="arch absolute -inset-3 border border-sand-300" style={{ transform: "translateZ(-45px)" }} aria-hidden="true" />
            <div className="arch absolute -inset-7 bg-mist/60" style={{ transform: "translateZ(-90px)" }} aria-hidden="true" />
            <div style={{ transform: "translateZ(10px)" }} className="arch relative aspect-[4/5] overflow-hidden bg-sand-100 shadow-[0_30px_80px_-30px_rgba(36,64,61,0.45)]">
              <Image
                src={profile.photo}
                alt="Portrait of Descellia Ng smiling, wearing a beige jacket, on a wooden terrace with plants"
                fill
                priority
                sizes="(min-width: 1024px) 40vw, 90vw"
                className="object-cover object-[50%_30%]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-sea-800/25 via-transparent to-transparent" aria-hidden="true" />
            </div>
          </motion.div>

          <motion.div style={{ y: lineY, z: 60 }} className="pointer-events-none absolute -bottom-8 -left-16 -right-10 h-40 text-paper/90" aria-hidden="true">
            <TideLines className="h-full w-full" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, rotate: -40 }}
            animate={{ opacity: 1, rotate: 0 }}
            transition={{ duration: 1.4, ease, delay: 0.6 }}
            style={{ z: 110 }}
            className="absolute -left-6 top-10 hidden h-28 w-28 rounded-full bg-paper/85 p-1 text-sea shadow-sm backdrop-blur sm:block lg:-left-12"
          >
            <RingBadge text="Data · AI · Design · Evaluation · " className="h-full w-full" />
          </motion.div>

        </motion.div>
      </div>
    </section>
  );
}
