import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import styles from "./EditorSelect.module.css";

export function EditorSelect({
  className,
  children,
  ...props
}: ComponentProps<"select">) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <select
        {...props}
        className={cn(
          styles.select,
          "w-full cursor-pointer rounded-xl border border-zinc-200/80 bg-white/80 py-2 pr-8 pl-3 text-xs text-zinc-900 transition-colors hover:border-zinc-300 focus-visible:border-sky-400 focus-visible:outline-none dark:border-white/10 dark:bg-black/40 dark:text-zinc-100 dark:hover:border-white/20"
        )}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500 dark:text-zinc-400"
      />
    </div>
  );
}
