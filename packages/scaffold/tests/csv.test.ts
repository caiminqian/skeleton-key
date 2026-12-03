import { describe, expect, it } from "vitest";
import { CsvParseError, parseCsv, parseCsvWithHeaders } from "../src/csv";

describe("parseCsv", () => {
  it("parses quoted commas, escaped quotes, and embedded newlines", () => {
    const rows = parseCsv('name,note\r\n"Boo, the ghost","said ""hi""\nthen left"\r\n');

    expect(rows).toEqual([
      ["name", "note"],
      ["Boo, the ghost", 'said "hi"\nthen left'],
    ]);
  });

  it("strips a UTF-8 BOM and skips blank lines", () => {
    expect(parseCsv("\uFEFFa,b\n\n1,2\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("rejects an unterminated quoted field", () => {
    expect(() => parseCsv('a,"b')).toThrow(CsvParseError);
  });

  it("rejects ragged rows and duplicate headers", () => {
    expect(() => parseCsvWithHeaders("a,b\n1\n")).toThrow(/expected 2/);
    expect(() => parseCsvWithHeaders("a,A\n1,2\n")).toThrow(/duplicate/);
  });
});
