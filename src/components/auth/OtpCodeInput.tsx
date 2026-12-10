"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const CODE_LENGTH = 6;

export function OtpCodeInput({ value, onChange, readOnly }: {
  value: string;
  onChange: (value: string) => void;
  readOnly: boolean;
}) {
  const [caret, setCaret] = useState(0);

  return (
    <div className="group relative mt-2">
      <input
        id="mfa-code"
        name="mfa-code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        required
        readOnly={readOnly}
        value={value}
        onChange={(event) => {
          const input = event.currentTarget;
          const digits = input.value.replace(/\D/g, "").slice(0, CODE_LENGTH);
          const beforeCaret = input.value.slice(0, input.selectionStart ?? digits.length);
          onChange(digits);
          setCaret(beforeCaret.replace(/\D/g, "").length);
        }}
        onSelect={(event) => setCaret(event.currentTarget.selectionStart ?? value.length)}
        onClick={(event) => {
          if (event.detail === 0) return;
          const input = event.currentTarget;
          const { left, width } = input.getBoundingClientRect();
          const slot = Math.floor(((event.clientX - left) / width) * CODE_LENGTH);
          const start = Math.max(0, Math.min(slot, value.length, CODE_LENGTH - 1));
          input.setSelectionRange(start, Math.min(start + 1, value.length));
          setCaret(start);
        }}
        onPaste={(event) => {
          if (readOnly) return;
          const digits = event.clipboardData.getData("text").replace(/\D/g, "");
          if (digits.length !== CODE_LENGTH) return;
          event.preventDefault();
          onChange(digits);
          setCaret(CODE_LENGTH);
        }}
        className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
      />
      <div aria-hidden="true" className="grid grid-cols-6 gap-1.5 sm:gap-2">
        {Array.from({ length: CODE_LENGTH }, (_, index) => (
          <span
            key={index}
            className={cn(
              "flex h-12 items-center justify-center rounded-xl border border-zinc-200/80 bg-white/80 font-mono text-lg font-semibold text-zinc-900 transition-colors dark:border-white/10 dark:bg-black/40 dark:text-zinc-100",
              index === Math.min(caret, value.length, CODE_LENGTH - 1) &&
                "group-focus-within:border-sky-400 group-focus-within:ring-1 group-focus-within:ring-sky-400/40"
            )}
          >
            {value[index]}
          </span>
        ))}
      </div>
    </div>
  );
}
