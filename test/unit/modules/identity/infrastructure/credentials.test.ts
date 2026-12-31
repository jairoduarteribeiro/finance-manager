import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { compromised } from "@/modules/identity/infrastructure/credentials";

const password = "Synthetic policy test password";
const digest = createHash("sha1").update(password).digest("hex").toUpperCase();
const prefix = digest.slice(0, 5);
const suffix = digest.slice(5);
const unrelated = `${"0".repeat(35)}:4`;
afterEach(() => vi.unstubAllGlobals());

describe("breached password check", () => {
  it("sends only the prefix with padding enabled and detects a positive match", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(new Response(`${unrelated}\r\n${suffix}:3\n`));
    vi.stubGlobal("fetch", fetch);
    await expect(compromised(password)).resolves.toBe(true);
    expect(fetch).toHaveBeenCalledWith(
      `https://api.pwnedpasswords.com/range/${prefix}`,
      expect.objectContaining({
        headers: { "Add-Padding": "true" },
        cache: "no-store",
      }),
    );
  });

  it.each([unrelated, `${suffix}:0`])(
    "ignores misses and padded zero-count entries",
    async (body) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body)));
      await expect(compromised(password)).resolves.toBe(false);
    },
  );

  it.each([
    new Response("outage", { status: 503 }),
    new Response("not a range response"),
  ])("rejects an unavailable or malformed response", async (response) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
    await expect(compromised(password)).rejects.toThrow(
      "passwordCheckUnavailable",
    );
  });

  it("rejects when the network request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("network unavailable")),
    );
    await expect(compromised(password)).rejects.toThrow(
      "passwordCheckUnavailable",
    );
  });
});
