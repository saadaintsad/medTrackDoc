"use server";
// Server Actions for the Find patient and Save prescription buttons. They run only on the server.

import { todayInDhaka } from "@/lib/dates";
import { cleanEmail, cleanPhone } from "@/lib/patient-input";
import { searchPatient, type SearchResult } from "@/lib/patients";
import {
  checkPrescription,
  readObject,
  readText,
  type FormErrors,
  type PrescriptionInput,
} from "@/lib/prescription-input";
import { isAlreadySaved, isReservedFor, saveToDatabase } from "@/lib/prescriptions";
import { getLoggedInDoctor } from "@/lib/session";

export type FindPatientResult =
  | SearchResult
  | { status: "empty" }
  | { status: "invalid"; wrongPhone: boolean; wrongEmail: boolean }
  | { status: "logged-out" }
  | { status: "no-database" };

// Only reads from the database. It saves nothing.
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

export type SaveResult =
  | { status: "saved" | "already-saved"; id: string }
  | { status: "invalid"; errors: FormErrors }
  | { status: "patient-changed"; search: SearchResult }
  | { status: "date-changed"; today: string }
  | { status: "wrong-id" }
  | { status: "logged-out" }
  | { status: "no-answer" };

// The type says what our form sends, but anyone can send anything. So every value is checked.
export async function savePrescription(input: PrescriptionInput): Promise<SaveResult> {
  try {
    const doctor = await getLoggedInDoctor();
    if (!doctor) return { status: "logged-out" };

    const form = readObject(input);
    const id = readText(form.id);
    if (!isReservedFor(id, readText(form.signature), doctor.id)) return { status: "wrong-id" };
    // Save was pressed again after an answer that never arrived.
    if (await isAlreadySaved(id)) return { status: "already-saved", id };

    // The form was open past midnight. The doctor must see the new date first.
    const today = todayInDhaka();
    if (form.issueDate !== today) return { status: "date-changed", today };

    const { errors, prescription } = checkPrescription(input, today);
    if (errors) return { status: "invalid", errors };

    // Search again: another doctor may have changed something since the first search.
    const search = await searchPatient(prescription.phone, prescription.email);
    const patientId = search.status === "found" ? search.patient.id : null;
    const isSamePatient =
      (search.status === "found" || search.status === "new") && patientId === form.patientId;
    if (!isSamePatient) {
      // Two saves at the same moment: the first one may have just added this patient.
      if (await isAlreadySaved(id)) return { status: "already-saved", id };
      return { status: "patient-changed", search };
    }

    const answer = await saveToDatabase(id, doctor.id, today, patientId, prescription);
    if (answer === "patient-changed") {
      return {
        status: "patient-changed",
        search: await searchPatient(prescription.phone, prescription.email),
      };
    }
    return { status: answer, id };
  } catch (error) {
    // Seen only in the server's log.
    console.error("Save prescription failed:", error);
    return { status: "no-answer" };
  }
}
