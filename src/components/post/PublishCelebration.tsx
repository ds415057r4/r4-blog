"use client";

import { useEffect } from "react";

const COLORS = ["#facc15", "#fb7185", "#a78bfa", "#38bdf8", "#34d399"];
const PIECES_PER_SIDE = 36;
const DURATION = 1.55;
const BURST_DELAY = 0.08;

let pendingCelebration: { postId: string; expiresAt: number } | null = null;

export function queuePublishCelebration(postId: string) {
  pendingCelebration = { postId, expiresAt: Date.now() + 60_000 };
}

export function PublishCelebration({ postId }: { postId: string }) {
  useEffect(() => {
    let canvas: HTMLCanvasElement | null = null;
    let frame = requestAnimationFrame(() => {
      if (pendingCelebration?.postId !== postId) return;

      const { expiresAt } = pendingCelebration;
      pendingCelebration = null;
      if (
        Date.now() > expiresAt ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }

      const width = window.innerWidth;
      const height = window.innerHeight;
      const pixelRatio = Math.min(window.devicePixelRatio, 2);
      const overlay = document.createElement("canvas");
      const context = overlay.getContext("2d");
      if (!context) return;

      overlay.width = Math.round(width * pixelRatio);
      overlay.height = Math.round(height * pixelRatio);
      overlay.className = "pointer-events-none fixed inset-0 z-50 h-full w-full print:hidden";
      overlay.setAttribute("aria-hidden", "true");
      document.body.append(overlay);
      canvas = overlay;
      context.scale(pixelRatio, pixelRatio);

      const horizontalSpeed = Math.min(Math.max(width * 0.45, 170), 540);
      const pieces = [1, -1].flatMap((direction, side) =>
        Array.from({ length: PIECES_PER_SIDE }, (_, index) => ({
          x: side === 0 ? 0 : width,
          y: height * 0.68 + (Math.random() - 0.5) * 26,
          vx: direction * horizontalSpeed * (0.48 + Math.random() * 0.72),
          vy: -140 - Math.random() * 300,
          color: COLORS[(index + side * 2) % COLORS.length],
          width: 4 + Math.random() * 5,
          height: 5 + Math.random() * 7,
          angle: Math.random() * Math.PI * 2,
          spin: direction * (2 + Math.random() * 7),
          flutter: 5 + Math.random() * 11,
          lifetime: 1.05 + Math.random() * (DURATION - 1.05),
          delay: side * BURST_DELAY,
        }))
      );

      const startedAt = performance.now();
      const draw = (now: number) => {
        const elapsed = (now - startedAt) / 1000;
        if (elapsed > DURATION + BURST_DELAY) {
          overlay.remove();
          return;
        }

        context.clearRect(0, 0, width, height);
        for (const piece of pieces) {
          const age = elapsed - piece.delay;
          if (age < 0 || age >= piece.lifetime) continue;

          const flutter = Math.abs(Math.cos(piece.angle + age * piece.flutter));
          const paperWidth = piece.width * (0.25 + 0.75 * flutter);
          context.save();
          context.translate(
            piece.x + piece.vx * age * (1 - age * 0.27),
            piece.y + piece.vy * age + 255 * age ** 2
          );
          context.rotate(piece.angle + piece.spin * age);
          context.globalAlpha = Math.min(1, (piece.lifetime - age) * 4);
          context.fillStyle = piece.color;
          context.fillRect(
            -paperWidth / 2,
            -piece.height / 2,
            paperWidth,
            piece.height
          );
          context.restore();
        }

        frame = requestAnimationFrame(draw);
      };

      frame = requestAnimationFrame(draw);
    });

    return () => {
      cancelAnimationFrame(frame);
      canvas?.remove();
    };
  }, [postId]);

  return null;
}
