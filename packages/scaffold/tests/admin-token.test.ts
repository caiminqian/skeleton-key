import { describe, expect, it } from "vitest";
import { bearerToken, tokensMatch } from "../src/admin-token";

describe("admin token helpers", () => {
  it("extracts bearer tokens case-insensitively", () => {
    expect(bearerToken("Bearer abc123")).toBe("abc123");
    expect(bearerToken("bearer   abc123  ")).toBe("abc123");
    expect(bearerToken("Basic abc123")).toBeNull();
    expect(bearerToken(null)).toBeNull();
  });

  it("rejects mismatched, missing, and empty tokens", () => {
    expect(tokensMatch("secret", "secret")).toBe(true);
    expect(tokensMatch("secret", "secreu")).toBe(false);
    expect(tokensMatch("short", "longer-token")).toBe(false);
    expect(tokensMatch(null, "secret")).toBe(false);
    expect(tokensMatch("", "secret")).toBe(false);
    expect(tokensMatch("secret", "")).toBe(false);
  });
});
