"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";

const PopulationGraph = dynamic(() => import("./PopulationGraph"), { ssr: false });

const query = "(min-width: 1280px)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(query);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** The 3D graph next to the Research heading. Wide screens only (the heading leaves room for it from 1280px); three.js is not loaded on smaller screens. */
export function ResearchGraph() {
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
  if (!wide) return null;
  return (
    <div className="absolute -top-4 right-0 hidden w-[24rem] xl:block">
      <PopulationGraph className="h-[24rem] w-full" />
      <p className="-mt-2 text-center text-[0.68rem] uppercase tracking-[0.24em] text-sage/80">Illustrative kNN graph · drag to rotate</p>
    </div>
  );
}
