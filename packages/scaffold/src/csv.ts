/**
 * A small RFC 4180-style CSV parser.
 *
 * It deliberately supports only what the Cauldron import needs: commas,
 * double-quoted fields, escaped quotes (""), CRLF/LF line endings, blank
 * lines, and an optional UTF-8 BOM. No dependency, no type guessing.
 */

export class CsvParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CsvParseError";
  }
}

export interface ParsedCsv {
  headers: string[];
  rows: string[][];
}

export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let fieldStarted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"' && !fieldStarted) {
      inQuotes = true;
      fieldStarted = true;
      continue;
    }

    if (char === ",") {
      row.push(field);
      field = "";
      fieldStarted = false;
      continue;
    }

    if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") {
        i += 1;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      fieldStarted = false;
      continue;
    }

    field += char;
    fieldStarted = true;
  }

  if (inQuotes) {
    throw new CsvParseError("unterminated quoted field");
  }

  // Only emit the final row when the input did not end with a newline, or
  // when it contains real content beyond the trailing empty line.
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((candidate) => candidate.some((value) => value.trim() !== ""));
}

export function parseCsvWithHeaders(input: string): ParsedCsv {
  const rows = parseCsv(input);
  const headerRow = rows[0];

  if (!headerRow) {
    throw new CsvParseError("CSV is empty");
  }

  const headers = headerRow.map((header) => header.trim());
  if (headers.some((header) => header === "")) {
    throw new CsvParseError("CSV header contains an empty column name");
  }

  const seen = new Set<string>();
  for (const header of headers) {
    const normalized = header.toLowerCase();
    if (seen.has(normalized)) {
      throw new CsvParseError(`duplicate CSV header: ${header}`);
    }
    seen.add(normalized);
  }

  const body = rows.slice(1);
  for (const [index, candidate] of body.entries()) {
    if (candidate.length !== headers.length) {
      throw new CsvParseError(
        `row ${index + 2} has ${candidate.length} columns, expected ${headers.length}`,
      );
    }
  }

  return { headers, rows: body };
}
