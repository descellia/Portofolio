"use client";

import { useEffect, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  NormalBlending,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from "three";

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  varying float vHeight;
  varying float vDepth;

  void main() {
    vec3 p = position;
    float t = uTime * 0.45;
    float h = sin(p.x * 0.55 + t) * 0.28
            + sin(p.z * 0.8 - t * 1.2) * 0.22
            + sin((p.x + p.z) * 0.35 + t * 0.7) * 0.32;
    p.y += h;
    vHeight = h;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDepth = -mv.z;
    gl_PointSize = uSize * (6.0 / vDepth);
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uLow;
  uniform vec3 uHigh;
  varying float vHeight;
  varying float vDepth;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.1, d);
    vec3 col = mix(uLow, uHigh, smoothstep(-0.6, 0.6, vHeight));
    float fade = smoothstep(16.0, 4.0, vDepth);
    gl_FragColor = vec4(col, soft * fade * 0.42);
  }
`;

/**
 * A slow, dotted ocean surface rendered with three.js. Decorative only:
 * pauses when off-screen or in a hidden tab, renders one still frame when the
 * visitor prefers reduced motion, and renders nothing if WebGL is unavailable.
 */
export default function OceanWaves({ className }: { className?: string }) {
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
    const small = window.matchMedia("(max-width: 640px)").matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";

    const scene = new Scene();
    const camera = new PerspectiveCamera(45, 1, 0.1, 60);
    camera.position.set(0, 2, 7);
    camera.lookAt(0, 0, -2);

    // Grid of points on the XZ plane
    const cols = small ? 60 : 110;
    const rows = small ? 30 : 46;
    const width = 26;
    const depth = 16;
    const positions = new Float32Array(cols * rows * 3);
    let k = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        positions[k++] = (c / (cols - 1) - 0.5) * width;
        positions[k++] = 0;
        positions[k++] = 3 - (r / (rows - 1)) * depth;
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));

    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: (small ? 3.4 : 3.8) * renderer.getPixelRatio() },
        uLow: { value: new Color("#a9c1bb") },
        uHigh: { value: new Color("#3e6763") },
      },
    });
    const points = new Points(geometry, material);
    scene.add(points);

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

    // Gentle camera drift toward the pointer
    let targetX = 0;
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      targetX = (e.clientX / window.innerWidth - 0.5) * 1.2;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    let raf = 0;
    let visible = true;
    let last = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      elapsed += Math.min(now - last, 50) / 1000;
      last = now;
      material.uniforms.uTime.value = elapsed;
      camera.position.x += (targetX - camera.position.x) * 0.03;
      camera.lookAt(0, 0, -2);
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
      material.uniforms.uTime.value = 2;
      renderer.render(scene, camera);
    } else {
      start();
    }

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className={className} aria-hidden="true" />;
}
