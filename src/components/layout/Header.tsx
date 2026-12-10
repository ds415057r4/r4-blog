"use client";

import { Home, LogOut, Moon, PenSquare, Sun } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { cn } from "@/lib/utils";

const HOLD_DURATION_MS = 650;

const FLOATING_ICON_BTN_CLASS =
  "inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200/80 bg-white/75 text-zinc-600 shadow-[0_8px_24px_-8px_rgba(15,23,42,0.12)] backdrop-blur-xl transition hover:border-zinc-300 hover:bg-white/90 hover:text-zinc-900 dark:border-white/[0.12] dark:bg-[#0b0d12]/70 dark:text-zinc-300 dark:shadow-[0_10px_30px_-8px_rgba(0,0,0,0.75)] dark:hover:border-white/25 dark:hover:bg-[#0b0d12]/85 dark:hover:text-zinc-100";

interface HeaderProps {
  siteTitle: string;
  isOwner: boolean;
}

export function Header({ siteTitle, isOwner }: HeaderProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [visible, setVisible] = useState(true);
  const [holding, setHolding] = useState(false);
  const lastScrollYRef = useRef(0);
  const holdTimerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);
  const router = useRouter();

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHolding(false);
  }, []);

  useEffect(() => {
    setMounted(true);
    lastScrollYRef.current = Math.max(0, window.scrollY);

    const onScroll = () => {
      const currentY = Math.max(0, window.scrollY);
      if (currentY <= 48) {
        setVisible(true);
        lastScrollYRef.current = currentY;
        return;
      }

      const delta = currentY - lastScrollYRef.current;
      if (Math.abs(delta) < 8) return;

      if (delta > 0 && currentY > 80) {
        setVisible(false);
      } else if (delta < 0) {
        setVisible(true);
      }

      lastScrollYRef.current = currentY;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearHoldTimer();
    };
  }, [clearHoldTimer]);

  const handleThemePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (isOwner || e.button !== 0) return;
    longPressedRef.current = false;
    clearHoldTimer();
    setHolding(true);
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      longPressedRef.current = true;
      setHolding(false);
      router.push("/login");
    }, HOLD_DURATION_MS);
  };

  const handleThemeClick = () => {
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  const handleLogout = async () => {
    if (!isSupabaseConfigured()) return;
    setLoggingOut(true);
    try {
      const supabase = createBrowserSupabaseClient();
      await supabase.auth.signOut();
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header
      aria-hidden={!visible}
      className={cn(
        "pointer-events-none sticky top-4 z-40 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] print:hidden",
        visible ? "translate-y-0 opacity-100" : "-translate-y-20 opacity-0"
      )}
    >
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          title={siteTitle}
          aria-label={`${siteTitle} 홈`}
          className={cn(
            FLOATING_ICON_BTN_CLASS,
            visible ? "pointer-events-auto" : "pointer-events-none"
          )}
        >
          <Home className="h-4 w-4" />
        </Link>

        <div
          className={cn(
            "flex items-center gap-2",
            visible ? "pointer-events-auto" : "pointer-events-none"
          )}
        >
          {isOwner && (
            <Link
              href="/write"
              title="글쓰기"
              aria-label="글쓰기"
              className={cn("prismatic-border", FLOATING_ICON_BTN_CLASS)}
            >
              <PenSquare className="h-4 w-4" />
            </Link>
          )}

          <button
            type="button"
            onPointerDown={handleThemePointerDown}
            onPointerUp={clearHoldTimer}
            onPointerLeave={clearHoldTimer}
            onPointerCancel={clearHoldTimer}
            onContextMenu={(e) => {
              if (!isOwner) e.preventDefault();
            }}
            onClick={handleThemeClick}
            aria-label="테마 전환"
            className={cn(
              FLOATING_ICON_BTN_CLASS,
              "select-none touch-none",
              holding && "scale-95 border-sky-400/60 dark:border-sky-400/60"
            )}
          >
            {mounted ? (
              resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )
            ) : (
              <span className="h-4 w-4" />
            )}
          </button>

          {isOwner && (
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              title="로그아웃"
              aria-label="로그아웃"
              className={cn(
                FLOATING_ICON_BTN_CLASS,
                "disabled:opacity-50 hover:border-rose-500/70 hover:text-rose-600 dark:hover:border-rose-400/70 dark:hover:text-rose-400"
              )}
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
