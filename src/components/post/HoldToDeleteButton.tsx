"use client";

import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const HOLD_DURATION_MS = 1000;

export function HoldToDeleteButton({
  deleting,
  describedBy,
  onDelete,
}: {
  deleting: boolean;
  describedBy: string;
  onDelete: () => void;
}) {
  const [holding, setHolding] = useState(false);
  const activeHold = useRef<{ input: number | string; timer: number } | null>(null);

  const cancelHold = useCallback(() => {
    if (!activeHold.current) return;
    window.clearTimeout(activeHold.current.timer);
    activeHold.current = null;
    setHolding(false);
  }, []);

  const startHold = (input: number | string) => {
    if (deleting || activeHold.current) return;

    setHolding(true);
    const timer = window.setTimeout(() => {
      activeHold.current = null;
      setHolding(false);
      onDelete();
    }, HOLD_DURATION_MS);

    activeHold.current = { input, timer };
  };

  const endHold = (input: number | string) => {
    if (activeHold.current?.input === input) cancelHold();
  };

  const handleEnterDown = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.key !== "Enter" || event.isComposing ||
      event.shiftKey || event.altKey || event.ctrlKey || event.metaKey
    ) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) startHold("Enter");
  });

  useEffect(() => {
    const handleEnterUp = (event: KeyboardEvent) => {
      if (event.key === "Enter" && activeHold.current?.input === "Enter") {
        cancelHold();
      }
    };

    window.addEventListener("keydown", handleEnterDown, true);
    window.addEventListener("keyup", handleEnterUp, true);
    window.addEventListener("blur", cancelHold);
    document.addEventListener("visibilitychange", cancelHold);

    return () => {
      window.removeEventListener("keydown", handleEnterDown, true);
      window.removeEventListener("keyup", handleEnterUp, true);
      window.removeEventListener("blur", cancelHold);
      document.removeEventListener("visibilitychange", cancelHold);
      if (activeHold.current) {
        window.clearTimeout(activeHold.current.timer);
        activeHold.current = null;
      }
    };
  }, [cancelHold]);

  return (
    <button
      type="button"
      disabled={deleting}
      aria-busy={deleting}
      aria-describedby={describedBy}
      onPointerDown={(event) => {
        if (event.button === 0 && event.isPrimary) startHold(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (activeHold.current?.input !== event.pointerId) return;
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < left || event.clientX > right ||
          event.clientY < top || event.clientY > bottom
        ) {
          cancelHold();
        }
      }}
      onPointerUp={(event) => endHold(event.pointerId)}
      onPointerLeave={(event) => endHold(event.pointerId)}
      onPointerCancel={(event) => endHold(event.pointerId)}
      onLostPointerCapture={(event) => endHold(event.pointerId)}
      onKeyDown={(event) => {
        if (event.key !== " ") return;
        if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        if (!event.repeat) startHold(event.key);
      }}
      onKeyUp={(event) => endHold(event.key)}
      onBlur={cancelHold}
      onContextMenu={(event) => event.preventDefault()}
      className="relative isolate inline-flex touch-none items-center gap-1.5 overflow-hidden rounded-full bg-rose-950 px-4 py-1.5 text-xs font-medium text-white select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 -z-10 origin-left bg-rose-700",
          holding || deleting ? "scale-x-100" : "scale-x-0",
          holding && "transition-transform ease-linear"
        )}
        style={{ transitionDuration: holding ? `${HOLD_DURATION_MS}ms` : "0ms" }}
      />
      {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      <span>영구 삭제</span>
    </button>
  );
}
