"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";

export function DotMatrixBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let animationFrameId = 0;
    let time = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.offsetWidth;
      const height = canvas.offsetHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      const width = canvas.offsetWidth;
      const height = canvas.offsetHeight;
      ctx.clearRect(0, 0, width, height);

      const isDark = resolvedTheme !== "light";
      const spacing = 18;
      const cols = Math.ceil(width / spacing);
      const rows = Math.ceil(height / spacing);

      for (let r = 0; r < rows; r++) {
        const y = r * spacing + 10;
        const verticalFade = Math.max(0, 1 - y / height);
        if (verticalFade <= 0.02) continue;

        for (let c = 0; c < cols; c++) {
          const x = c * spacing + 10;
          const wave =
            Math.sin(x * 0.012 + time) * Math.cos(y * 0.016 - time * 0.7);
          const intensity = (wave + 1) * 0.5;
          const alpha =
            (isDark ? 0.025 + intensity * 0.095 : 0.02 + intensity * 0.055) *
            verticalFade;
          const radius = 0.75 + intensity * 0.75;

          ctx.fillStyle = isDark
            ? `rgba(125, 211, 252, ${alpha.toFixed(3)})`
            : `rgba(59, 130, 246, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReducedMotion) {
        time += 0.015;
        animationFrameId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      window.removeEventListener("resize", resize);
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
    };
  }, [resolvedTheme]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-64 overflow-hidden print:hidden"
    >
      <div className="obsidian-ambient-glow absolute inset-0" />
      <canvas
        ref={canvasRef}
        className="h-full w-full opacity-90 [mask-image:linear-gradient(to_bottom,black_10%,transparent_95%)]"
      />
    </div>
  );
}
