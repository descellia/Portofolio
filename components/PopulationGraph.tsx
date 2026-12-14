"use client";

import { useEffect, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  LineBasicMaterial,
  LineSegments,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from "three";

/**
 * Decorative 3D "population graph": respondents as nodes, each linked to its nearest
 * neighbours (a kNN graph, like the thesis). It turns slowly, can be dragged, and a soft
 * highlight hops between nodes and their neighbours, a visual nod to graph attention.
 * The layout is random and illustrative only: it is not the thesis data.
 */

const NODE_VS = /* glsl */ `
  attribute float aGlow;
  uniform float uSize;
  varying float vGlow;
  varying float vDepth;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vGlow = aGlow;
    vDepth = -mv.z;
    gl_PointSize = uSize * (1.0 + aGlow * 1.2) * (7.0 / vDepth);
    gl_Position = projectionMatrix * mv;
  }
`;

const NODE_FS = /* glsl */ `
  uniform vec3 uBase;
  uniform vec3 uHot;
  varying float vGlow;
  varying float vDepth;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.05, d);
    float fog = smoothstep(11.0, 4.5, vDepth);
    vec3 col = mix(uBase, uHot, vGlow);
    gl_FragColor = vec4(col, core * (0.35 + 0.65 * fog) * (0.75 + vGlow * 0.25));
  }
`;

function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export default function PopulationGraph({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = "block";
    el.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(40, 1, 0.1, 50);
    camera.position.set(0, 0, 9.4);

    // Nodes: points spread through a soft sphere
    const N = 90;
    const K = 3;
    const rand = seeded(42);
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const u = rand() * 2 - 1;
      const th = rand() * Math.PI * 2;
      const r = 2.6 * Math.cbrt(0.25 + rand() * 0.75);
      const s = Math.sqrt(1 - u * u);
      pos[i * 3] = r * s * Math.cos(th) * 1.15;
      pos[i * 3 + 1] = r * u * 0.9;
      pos[i * 3 + 2] = r * s * Math.sin(th);
    }

    // Edges: each node to its K nearest neighbours (deduplicated)
    const neighbours: number[][] = Array.from({ length: N }, () => []);
    const edgeSet = new Set<string>();
    const edges: [number, number][] = [];
    for (let i = 0; i < N; i++) {
      const d: [number, number][] = [];
      for (let j = 0; j < N; j++) {
        if (i === j) continue;
        const dx = pos[i * 3] - pos[j * 3];
        const dy = pos[i * 3 + 1] - pos[j * 3 + 1];
        const dz = pos[i * 3 + 2] - pos[j * 3 + 2];
        d.push([dx * dx + dy * dy + dz * dz, j]);
      }
      d.sort((a, b) => a[0] - b[0]);
      for (let k = 0; k < K; k++) {
        const j = d[k][1];
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (edgeSet.has(key)) continue;
        edgeSet.add(key);
        edges.push([i, j]);
        neighbours[i].push(j);
        neighbours[j].push(i);
      }
    }

    const group = new Group();
    scene.add(group);

    const glow = new Float32Array(N);
    const nodeGeo = new BufferGeometry();
    nodeGeo.setAttribute("position", new BufferAttribute(pos, 3));
    nodeGeo.setAttribute("aGlow", new BufferAttribute(glow, 1));
    const nodeMat = new ShaderMaterial({
      vertexShader: NODE_VS,
      fragmentShader: NODE_FS,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uSize: { value: 8.5 * renderer.getPixelRatio() },
        uBase: { value: new Color("#e3ebe8") },
        uHot: { value: new Color("#e8d9c2") },
      },
    });
    group.add(new Points(nodeGeo, nodeMat));

    const linePos = new Float32Array(edges.length * 6);
    const lineCol = new Float32Array(edges.length * 6);
    edges.forEach(([a, b], e) => {
      linePos.set(pos.subarray(a * 3, a * 3 + 3), e * 6);
      linePos.set(pos.subarray(b * 3, b * 3 + 3), e * 6 + 3);
    });
    const lineGeo = new BufferGeometry();
    lineGeo.setAttribute("position", new BufferAttribute(linePos, 3));
    lineGeo.setAttribute("color", new BufferAttribute(lineCol, 3));
    const lineMat = new LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false });
    group.add(new LineSegments(lineGeo, lineMat));

    const base = new Color("#a9c1bb").multiplyScalar(0.55);
    const hot = new Color("#e8d9c2");
    const paintEdges = () => {
      edges.forEach(([a, b], e) => {
        const g = Math.max(glow[a], glow[b]) * Math.min(1, glow[a] + glow[b]);
        const c = base.clone().lerp(hot, g);
        lineCol.set([c.r, c.g, c.b, c.r, c.g, c.b], e * 6);
      });
      lineGeo.attributes.color.needsUpdate = true;
      nodeGeo.attributes.aGlow.needsUpdate = true;
    };
    paintEdges();

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    // Drag to rotate (mouse and touch); vertical touch drags still scroll the page
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let velY = 0.0022;
    let velX = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
      el.style.cursor = "grabbing";
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      velY = (e.clientX - lastX) * 0.0016;
      velX = (e.clientY - lastY) * 0.0016;
      group.rotation.y += velY * 4;
      group.rotation.x += velX * 4;
      lastX = e.clientX;
      lastY = e.clientY;
      if (reduced) renderer.render(scene, camera);
    };
    const onUp = (e: PointerEvent) => {
      dragging = false;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      el.style.cursor = "grab";
    };
    el.style.cursor = "grab";
    el.style.touchAction = "pan-y";
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);

    // "Attention" highlight: every so often one node and its neighbours light up, then fade
    let focus = 0;
    let nextHop = 0;
    let raf = 0;
    let visible = false;
    let last = performance.now();
    let t = 0;

    const frame = (now: number) => {
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      t += dt;
      if (t > nextHop) {
        // hop to a neighbour most of the time, so the highlight travels along edges
        const nb = neighbours[focus];
        focus = rand() < 0.75 && nb.length ? nb[Math.floor(rand() * nb.length)] : Math.floor(rand() * N);
        nextHop = t + 1.1;
      }
      for (let i = 0; i < N; i++) glow[i] *= Math.pow(0.18, dt);
      glow[focus] = Math.min(1, glow[focus] + dt * 3);
      for (const j of neighbours[focus]) glow[j] = Math.min(0.7, glow[j] + dt * 1.6);
      paintEdges();

      if (!dragging) {
        velY += (0.0022 - velY) * 0.02;
        velX *= 0.95;
        group.rotation.y += velY;
        group.rotation.x += velX;
        group.rotation.x += (Math.sin(t * 0.3) * 0.18 - group.rotation.x) * 0.01;
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (reduced || raf || !visible || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(el);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);

    if (reduced) {
      group.rotation.set(0.2, 0.6, 0);
      renderer.render(scene, camera);
    }

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      nodeGeo.dispose();
      nodeMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className={className} aria-hidden="true" />;
}
