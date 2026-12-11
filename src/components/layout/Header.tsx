"use client";

import { Home, Info, ListOrdered, LogIn, LogOut, Moon, PenSquare, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { cn } from "@/lib/utils";

const FLOATING_CONTROL_CLASS = "navigation-control shrink-0 shadow-sm backdrop-blur-xl transition-colors";
const FLOATING_ICON_BTN_CLASS = `${FLOATING_CONTROL_CLASS} size-8 sm:size-10`;
const PAGE_LINKS = [
  { href: "/", label: "홈", icon: Home },
  { href: "/series", label: "시리즈", icon: ListOrdered },
  { href: "/about", label: "소개", icon: Info },
] as const;

interface HeaderProps {
  siteTitle: string;
  isOwner: boolean;
}

export function Header({ siteTitle, isOwner }: HeaderProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [visible, setVisible] = useState(true);
  const lastScrollYRef = useRef(0);
  const router = useRouter();
  const pathname = usePathname();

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
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
        <nav
          aria-label="주요 메뉴"
          className={cn(
            "flex flex-wrap items-center gap-1 sm:gap-2",
            visible ? "pointer-events-auto" : "pointer-events-none"
          )}
        >
          {PAGE_LINKS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              title={href === "/" ? siteTitle : undefined}
              aria-current={pathname === href || (href !== "/" && pathname.startsWith(`${href}/`)) ? "page" : undefined}
              className={cn(FLOATING_CONTROL_CLASS, "h-8 gap-1 px-1.5 text-xs font-medium whitespace-nowrap sm:h-10 sm:gap-1.5 sm:px-3")}
            >
              <Icon aria-hidden="true" className="size-3.5 shrink-0 sm:size-4" />
              {label}
            </Link>
          ))}
        </nav>

        <div
          className={cn(
            "ml-auto flex items-center gap-1 sm:gap-2",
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
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            aria-label="테마 전환"
            className={FLOATING_ICON_BTN_CLASS}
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

          {!isOwner && (
            <Link
              href="/login"
              title="로그인"
              aria-label="로그인"
              className={FLOATING_ICON_BTN_CLASS}
            >
              <LogIn className="h-4 w-4" />
            </Link>
          )}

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
