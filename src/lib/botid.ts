import { checkBotId } from "botid/server";
import { NextResponse } from "next/server";

export async function rejectBotRequest(): Promise<NextResponse | null> {
  const verification = await checkBotId();
  if (verification.isBot && !verification.isVerifiedBot) {
    return NextResponse.json(
      { error: "자동화된 요청이 차단되었습니다." },
      { status: 403 }
    );
  }
  return null;
}
