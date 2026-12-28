// The API for the MedTrack backend: all prescriptions of one patient. Guide: docs/api.md
import type { NextRequest } from "next/server";
import { checkApiKey } from "@/lib/api-key";
import { cleanEmail, cleanPhone } from "@/lib/patient-input";
import { findPatientBy } from "@/lib/patients";
import { findAllPrescriptions } from "@/lib/prescriptions";

// GET /api/prescriptions?phone=... or GET /api/prescriptions?email=...
export async function GET(request: NextRequest) {
  // 1. The key comes first. Without it, the caller learns nothing else.
  const key = checkApiKey(request.headers.get("authorization"));
  if (key === "not-set") {
    console.error("API: PRESCRIPTION_API_KEY is not set, so every request is refused.");
    return sendError(500, "api_key_not_set", "The API key is not set on the server.");
  }
  if (key === "wrong") {
    return sendError(401, "invalid_key", "Send the right key in the Authorization header.");
  }

  // 2. Exactly one phone or one email.
  const phones = request.nextUrl.searchParams.getAll("phone");
  const emails = request.nextUrl.searchParams.getAll("email");
  if (phones.length + emails.length !== 1) {
    return sendError(400, "phone_or_email_required", "Give one phone or one email, not both.");
  }
  const column = phones.length === 1 ? "phone" : "email";
  const value = column === "phone" ? cleanPhone(phones[0]) : cleanEmail(emails[0]);
  if (!value) {
    return column === "phone"
      ? sendError(400, "invalid_phone", "Give a phone number like 01XXXXXXXXX (11 digits).")
      : sendError(400, "invalid_email", "Give an email like name@example.com.");
  }

  // 3. Read from the database. An unknown patient is not an error.
  try {
    const patient = await findPatientBy(column, value);
    const prescriptions = patient ? await findAllPrescriptions(patient.id) : [];
    return sendJson(200, { patient, prescriptions });
  } catch (error) {
    // The details are only for our server log, not for the caller.
    console.error("API:", error instanceof Error ? error.message : error);
    return sendError(503, "database_unavailable", "The database can't be reached. Try again later.");
  }
}

function sendError(status: number, code: string, message: string) {
  return sendJson(status, { error: { code, message } });
}

// There are no CORS headers here on purpose: browsers then block other websites.
function sendJson(status: number, body: unknown) {
  return Response.json(body, {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      // Nobody may keep a copy: not the browser, and no server in between.
      "Cache-Control": "private, no-store",
    },
  });
}
