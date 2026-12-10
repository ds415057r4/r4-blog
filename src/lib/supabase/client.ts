import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "./config";

export function createBrowserSupabaseClient() {
  const config = getSupabaseConfig();
  if (!config) {
    throw new Error(
      "Supabase가 설정되지 않았습니다. .env.local 파일을 확인해 주세요."
    );
  }
  return createBrowserClient(config.url, config.publishableKey);
}
