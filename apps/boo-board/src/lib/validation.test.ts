import { describe, expect, it } from "vitest";
import { MAX_BODY_LENGTH, validatePostInput } from "./validation";

describe("validatePostInput", () => {
  it("trims input and defaults a blank author to Anonymous", () => {
    expect(validatePostInput({ author: "   ", body: "  hello  " })).toEqual({
      ok: true,
      value: { author: "Anonymous", body: "hello" },
    });
  });

  it("rejects blank and oversized messages", () => {
    expect(validatePostInput({ body: "   " }).ok).toBe(false);
    expect(validatePostInput({ body: "x".repeat(MAX_BODY_LENGTH + 1) }).ok).toBe(false);
  });

  it("counts code points, not UTF-16 units", () => {
    const body = "👻".repeat(MAX_BODY_LENGTH);
    expect(validatePostInput({ body }).ok).toBe(true);
  });

  it("rejects non-object bodies", () => {
    expect(validatePostInput(null).ok).toBe(false);
    expect(validatePostInput("hello").ok).toBe(false);
  });
});
