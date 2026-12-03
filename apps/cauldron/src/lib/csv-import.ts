import { parseCsvWithHeaders } from "@skeleton-key/scaffold";

export const MAX_IMPORT_ROWS = 5_000;

export interface ImportRow {
  occurredOn: string;
  category: string;
  product: string;
  units: number;
  revenueCents: number;
}

export class ImportValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImportValidationError";
  }
}

const REQUIRED_HEADERS = ["date", "category", "product", "units", "revenue"] as const;

function headerIndex(headers: string[], name: string): number {
  const index = headers.findIndex((header) => header.trim().toLowerCase() === name);
  if (index === -1) {
    throw new ImportValidationError(
      `Missing column "${name}". Required headers: ${REQUIRED_HEADERS.join(", ")}.`,
    );
  }
  return index;
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function parseMoneyToCents(value: string): number {
  const match = /^\$?(\d{1,12})(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) {
    throw new ImportValidationError(`Invalid revenue value: "${value}".`);
  }

  const whole = Number(match[1]);
  const fraction = (match[2] ?? "").padEnd(2, "0");
  const cents = whole * 100 + Number(fraction);

  if (!Number.isSafeInteger(cents)) {
    throw new ImportValidationError(`Revenue value is too large: "${value}".`);
  }

  return cents;
}

/**
 * Parse and validate the Cauldron CSV format:
 *   date,category,product,units,revenue
 * Header names are case-insensitive; extra columns are ignored.
 */
export function parseSalesCsv(input: string): ImportRow[] {
  const { headers, rows } = parseCsvWithHeaders(input);

  if (rows.length === 0) {
    throw new ImportValidationError("CSV contains a header but no data rows.");
  }

  if (rows.length > MAX_IMPORT_ROWS) {
    throw new ImportValidationError(`CSV has ${rows.length} rows; the limit is ${MAX_IMPORT_ROWS}.`);
  }

  const indices = {
    date: headerIndex(headers, "date"),
    category: headerIndex(headers, "category"),
    product: headerIndex(headers, "product"),
    units: headerIndex(headers, "units"),
    revenue: headerIndex(headers, "revenue"),
  };

  return rows.map((row, index) => {
    const rowNumber = index + 2;
    const date = (row[indices.date] ?? "").trim();
    const category = (row[indices.category] ?? "").trim();
    const product = (row[indices.product] ?? "").trim();
    const unitsRaw = (row[indices.units] ?? "").trim();
    const revenueRaw = (row[indices.revenue] ?? "").trim();

    if (!isIsoDate(date)) {
      throw new ImportValidationError(`Row ${rowNumber}: date must be YYYY-MM-DD.`);
    }
    if (category === "" || category.length > 60) {
      throw new ImportValidationError(`Row ${rowNumber}: category must be 1-60 characters.`);
    }
    if (product === "" || product.length > 120) {
      throw new ImportValidationError(`Row ${rowNumber}: product must be 1-120 characters.`);
    }
    if (!/^\d+$/.test(unitsRaw) || Number(unitsRaw) > 1_000_000_000) {
      throw new ImportValidationError(`Row ${rowNumber}: units must be a non-negative integer.`);
    }

    return {
      occurredOn: date,
      category,
      product,
      units: Number(unitsRaw),
      revenueCents: parseMoneyToCents(revenueRaw),
    };
  });
}
