import { checkBotId } from "botid/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { rejectBotRequest } from "./botid";

vi.mock("botid/server", () => ({
  checkBotId: vi.fn(),
}));

describe("rejectBotRequest", () => {
  beforeEach(() => {
    vi.mocked(checkBotId).mockReset();
  });

  it("allows human traffic", async () => {
    vi.mocked(checkBotId).mockResolvedValue({
      isHuman: true,
      isBot: false,
      isVerifiedBot: false,
      bypassed: false,
    });

    await expect(rejectBotRequest()).resolves.toBeNull();
  });

  it("allows verified bots", async () => {
    vi.mocked(checkBotId).mockResolvedValue({
      isHuman: false,
      isBot: true,
      isVerifiedBot: true,
      bypassed: false,
    });

    await expect(rejectBotRequest()).resolves.toBeNull();
  });

  it("rejects unverified bots with 403 JSON", async () => {
    vi.mocked(checkBotId).mockResolvedValue({
      isHuman: false,
      isBot: true,
      isVerifiedBot: false,
      bypassed: false,
    });

    const response = await rejectBotRequest();
    expect(response?.status).toBe(403);
    await expect(response?.json()).resolves.toEqual({
      error: "자동화된 요청이 차단되었습니다.",
    });
  });
});
