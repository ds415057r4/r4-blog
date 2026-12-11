"use client";

import { SERIES_ACTION_CLASS } from "@/components/series/styles";

export default function SeriesError({ reset }: { reset: () => void }) {
  return (
    <div className="glass-card glass-card-static mx-auto my-8 max-w-2xl space-y-4 rounded-3xl p-6">
      <p role="alert" className="text-sm text-(--text-primary)">시리즈를 불러오지 못했습니다.</p>
      <button type="button" onClick={reset} className={SERIES_ACTION_CLASS}>다시 시도</button>
    </div>
  );
}
