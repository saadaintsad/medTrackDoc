// Finds a patient by phone, email or both. It only reads and never changes anything.
import "server-only";
import { getSupabase } from "./supabase";

export type Patient = {
  id: string;
  name: string;
  gender: string;
  phone: string | null;
  email: string | null;
};

export type SearchResult =
  | { status: "new"; phone: string | null; email: string | null }
  | {
      status: "found";
      patient: Patient;
      // What the patient already has, plus a typed value they do not have yet.
      phone: string | null;
      email: string | null;
      // Which one is not in the database yet. It is stored when the prescription is saved.
      toAdd: "phone" | "email" | null;
      latestAge: number | null;
    }
  | { status: "two-patients"; phoneOwnerId: string; emailOwnerId: string }
  // The patient already has another value in this field. We never overwrite it.
  | { status: "different-value"; patientId: string; field: "phone" | "email" };

// Phone and email must already be cleaned (lib/patient-input.ts). null means not given.
export async function searchPatient(
  phone: string | null,
  email: string | null,
): Promise<SearchResult> {
  // Both searches run at the same time.
  const [phoneOwner, emailOwner] = await Promise.all([
    phone ? findPatientBy("phone", phone) : null,
    email ? findPatientBy("email", email) : null,
  ]);

  if (phoneOwner && emailOwner && phoneOwner.id !== emailOwner.id) {
    return { status: "two-patients", phoneOwnerId: phoneOwner.id, emailOwnerId: emailOwner.id };
  }

  const patient = phoneOwner ?? emailOwner;
  if (!patient) return { status: "new", phone, email };

  // Compare what was typed with what this patient already has.
  if (phone && patient.phone && patient.phone !== phone) {
    return { status: "different-value", patientId: patient.id, field: "phone" };
  }
  if (email && patient.email && patient.email !== email) {
    return { status: "different-value", patientId: patient.id, field: "email" };
  }

  let toAdd: "phone" | "email" | null = null;
  if (phone && !patient.phone) toAdd = "phone";
  if (email && !patient.email) toAdd = "email";

  return {
    status: "found",
    patient,
    phone: patient.phone ?? phone,
    email: patient.email ?? email,
    toAdd,
    latestAge: await findLatestAge(patient.id),
  };
}

// Phone and email are unique in the database, so there is one patient or none.
export async function findPatientBy(
  column: "phone" | "email",
  value: string,
): Promise<Patient | null> {
  const { data, error } = await getSupabase()
    .from("patients")
    .select("id, name, gender, phone, email")
    .eq(column, value)
    .abortSignal(AbortSignal.timeout(10_000))
    .maybeSingle();
  if (error) throw new Error(`Could not search patients: ${error.message}`);
  return data;
}

// The age on the newest prescription, from any doctor. null if there is none.
async function findLatestAge(patientId: string): Promise<number | null> {
  const { data, error } = await getSupabase()
    .from("prescriptions")
    .select("patient_age")
    .eq("patient_id", patientId)
    .order("issue_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .abortSignal(AbortSignal.timeout(10_000))
    .maybeSingle();
  if (error) throw new Error(`Could not read the latest age: ${error.message}`);
  return data ? data.patient_age : null;
}
