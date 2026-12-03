import { NextResponse, type NextRequest } from "next/server";
import { CsvParseError } from "@skeleton-key/scaffold";
import { ImportValidationError, parseSalesCsv } from "@/lib/csv-import";
import { isAuthorized } from "@/lib/auth";
import { replaceSales } from "@/lib/sales";

export const dynamic = "force-dynamic";

const MAX_CSV_BYTES = 2_000_000;

function reply(body: unknown, status = 200): NextResponse {
  const response = NextResponse.json(body, { status });
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request.headers.get("authorization"))) {
    return reply({ error: "Unauthorized. Send a valid Bearer token." }, 401);
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > MAX_CSV_BYTES) {
    return reply({ error: "CSV is too large (2 MB limit)." }, 413);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return reply({ error: "Request body must be JSON: { csv: string }." }, 400);
  }

  if (typeof payload !== "object" || payload === null) {
    return reply({ error: "Request body must be JSON: { csv: string }." }, 400);
  }

  const csv = (payload as Record<string, unknown>).csv;
  if (typeof csv !== "string" || csv.trim() === "") {
    return reply({ error: "Provide CSV text in the \"csv\" field." }, 400);
  }

  if (Buffer.byteLength(csv, "utf8") > MAX_CSV_BYTES) {
    return reply({ error: "CSV is too large (2 MB limit)." }, 413);
  }

  try {
    const rows = parseSalesCsv(csv);
    const summary = replaceSales(rows);

    return reply({
      ok: true,
      imported: rows.length,
      summary,
    });
  } catch (error) {
    if (error instanceof ImportValidationError || error instanceof CsvParseError) {
      return reply({ error: error.message }, 400);
    }
    console.error("CSV import failed", error);
    return reply({ error: "Import failed unexpectedly. Nothing was written." }, 500);
  }
}
