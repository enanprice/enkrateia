import { describe, expect, it } from "vitest";
import { decryptText, encryptText, hashToken } from "@/lib/crypto";

describe("answer encryption", () => {
  it("round-trips text", () => {
    const blob = encryptText("I stop and blame myself", "answer-1");
    expect(decryptText(blob, "answer-1")).toBe("I stop and blame myself");
  });

  it("does not store plaintext", () => {
    expect(encryptText("secret words", "a").includes(Buffer.from("secret words"))).toBe(false);
  });

  it("uses a fresh IV each time", () => {
    expect(encryptText("same", "a").equals(encryptText("same", "a"))).toBe(false);
  });

  it("refuses to decrypt under a different answer id", () => {
    const blob = encryptText("moved row", "answer-1");
    expect(() => decryptText(blob, "answer-2")).toThrow();
  });

  it("detects tampering", () => {
    const blob = encryptText("tamper", "a");
    blob[blob.length - 1] ^= 1;
    expect(() => decryptText(blob, "a")).toThrow();
  });
});

describe("hashToken", () => {
  it("is deterministic and not the token", () => {
    expect(hashToken("abc")).toBe(hashToken("abc"));
    expect(hashToken("abc")).not.toContain("abc");
  });
});
