import { describe, expect, it } from "vitest";
import { ImportValidationError, parseMoneyToCents, parseSalesCsv } from "./csv-import";

describe("parseSalesCsv", () => {
  it("parses a valid CSV and converts revenue to integer cents", () => {
    const rows = parseSalesCsv(
      [
        "date,category,product,units,revenue",
        '2026-10-31,Potions,"Moonlit, Elixir",3,12.50',
        "2026-11-01,Charms,Pocket Fog,2,4",
      ].join("\n"),
    );

    expect(rows).toEqual([
      {
        occurredOn: "2026-10-31",
        category: "Potions",
        product: "Moonlit, Elixir",
        units: 3,
        revenueCents: 1250,
      },
      {
        occurredOn: "2026-11-01",
        category: "Charms",
        product: "Pocket Fog",
        units: 2,
        revenueCents: 400,
      },
    ]);
  });

  it("is case-insensitive about headers and ignores extra columns", () => {
    const rows = parseSalesCsv(
      "Date,Category,Product,Units,Revenue,Note\n2026-10-01,Curses,Hex,1,$0.99,hi",
    );
    expect(rows[0]?.revenueCents).toBe(99);
  });

  it("rejects missing headers, bad dates, bad numbers, and empty data", () => {
    expect(() => parseSalesCsv("category,product,units,revenue\nA,B,1,2")).toThrow(
      /Missing column "date"/,
    );
    expect(() => parseSalesCsv("date,category,product,units,revenue\n2026-02-30,A,B,1,2")).toThrow(
      /date must be/,
    );
    expect(() => parseSalesCsv("date,category,product,units,revenue\n2026-02-03,A,B,-1,2")).toThrow(
      /units must be/,
    );
    expect(() => parseSalesCsv("date,category,product,units,revenue")).toThrow(/no data rows/);
  });
});

describe("parseMoneyToCents", () => {
  it("handles dollars, cents, and one-decimal values without floats", () => {
    expect(parseMoneyToCents("1")).toBe(100);
    expect(parseMoneyToCents("1.5")).toBe(150);
    expect(parseMoneyToCents("$12.34")).toBe(1234);
    expect(parseMoneyToCents("0.09")).toBe(9);
  });

  it("rejects malformed and negative money", () => {
    expect(() => parseMoneyToCents("-1")).toThrow(ImportValidationError);
    expect(() => parseMoneyToCents("1.234")).toThrow(ImportValidationError);
    expect(() => parseMoneyToCents("12,34")).toThrow(ImportValidationError);
  });
});
