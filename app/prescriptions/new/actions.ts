"use server";
// Server Action for the Find patient button. It runs only on the server and saves nothing.

import { cleanEmail, cleanPhone } from "@/lib/patient-input";
import { searchPatient, type SearchResult } from "@/lib/patients";
import { getLoggedInDoctor } from "@/lib/session";

export type FindPatientResult =
  | SearchResult
  | { status: "empty" }
  | { status: "invalid"; wrongPhone: boolean; wrongEmail: boolean }
  | { status: "logged-out" }
  | { status: "no-database" };

export async function findPatient(formData: FormData): Promise<FindPatientResult> {
  try {
    // Anyone can call a Server Action without opening the page, so check the login here too.
    const doctor = await getLoggedInDoctor();
    if (!doctor) return { status: "logged-out" };

    const typedPhone = String(formData.get("phone") ?? "").trim();
    const typedEmail = String(formData.get("email") ?? "").trim();
    if (!typedPhone && !typedEmail) return { status: "empty" };

    const phone = cleanPhone(typedPhone);
    const email = cleanEmail(typedEmail);
    // An empty box is fine. A filled box that could not be cleaned is not.
    const wrongPhone = typedPhone !== "" && !phone;
    const wrongEmail = typedEmail !== "" && !email;
    if (wrongPhone || wrongEmail) return { status: "invalid", wrongPhone, wrongEmail };

    return await searchPatient(phone, email);
  } catch (error) {
    // Seen only in the server's log.
    console.error("Find patient failed:", error);
    return { status: "no-database" };
  }
}
