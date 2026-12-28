// Reserves, saves and reads prescriptions.
import "server-only";
import type { Patient } from "./patients";
import type { CheckedMedicine, CheckedPrescription } from "./prescription-input";
import { isSignatureRight, sign } from "./signature";
import { getSupabase } from "./supabase";

// The text we sign. "reservation" keeps it different from the text in the login cookie.
function reservationText(id: string, doctorId: string) {
  return `reservation:${id}:${doctorId}`;
}

// Called when the form opens. If it is never saved, this number is skipped.
export async function reservePrescriptionId(doctorId: string) {
  const { data, error } = await getSupabase()
    .rpc("reserve_prescription_id")
    .abortSignal(AbortSignal.timeout(10_000));
  if (error) throw new Error(`Could not reserve an ID: ${error.message}`);
  const id: string = data;
  return { id, signature: sign(reservationText(id, doctorId)) };
}

// False if the ID was made up, changed, or reserved for another doctor.
export function isReservedFor(id: string, signature: string, doctorId: string) {
  return isSignatureRight(reservationText(id, doctorId), signature);
}

export async function isAlreadySaved(id: string) {
  const { data, error } = await getSupabase()
    .from("prescriptions")
    .select("id")
    .eq("id", id)
    .abortSignal(AbortSignal.timeout(10_000))
    .maybeSingle();
  if (error) throw new Error(`Could not look for the prescription: ${error.message}`);
  return data !== null;
}

// Saves everything together or nothing (docs/schema-phase-5.sql).
export async function saveToDatabase(
  id: string,
  doctorId: string,
  issueDate: string,
  patientId: string | null,
  prescription: CheckedPrescription,
): Promise<"saved" | "already-saved" | "patient-changed"> {
  const { data, error } = await getSupabase()
    .rpc("save_prescription", {
      p_id: id,
      p_doctor_id: doctorId,
      p_issue_date: issueDate,
      p_patient_id: patientId,
      p_phone: prescription.phone,
      p_email: prescription.email,
      p_name: prescription.name,
      p_gender: prescription.gender,
      p_patient_age: prescription.age,
      p_follow_up_date: prescription.followUpDate,
      p_medicines: prescription.medicines,
      p_advices: prescription.advices,
    })
    .abortSignal(AbortSignal.timeout(10_000));

  // Another doctor was faster. 23505: this phone or email was just added to a patient.
  // MT001: this patient just got a different phone or email.
  if (error?.code === "23505" || error?.code === "MT001") return "patient-changed";
  if (error) throw new Error(`Could not save the prescription: ${error.message}`);
  return data;
}

export type SavedPrescription = {
  id: string;
  issue_date: string;
  patient_age: number;
  follow_up_date: string | null;
  patients: Patient;
  prescription_medicines: (CheckedMedicine & { position: number })[];
  prescription_advices: { position: number; text: string }[];
};

// null if it does not exist or another doctor wrote it.
export async function findPrescription(
  id: string,
  doctorId: string,
): Promise<SavedPrescription | null> {
  const { data, error } = await getSupabase()
    .from("prescriptions")
    .select(
      `id, issue_date, patient_age, follow_up_date,
       patients (id, name, gender, phone, email),
       prescription_medicines (position, name, strength, morning, noon, night, meal_timing, days),
       prescription_advices (position, text)`,
    )
    .eq("id", id)
    .eq("doctor_id", doctorId)
    .order("position", { referencedTable: "prescription_medicines" })
    .order("position", { referencedTable: "prescription_advices" })
    .abortSignal(AbortSignal.timeout(10_000))
    .maybeSingle<SavedPrescription>();
  if (error) throw new Error(`Could not load the prescription: ${error.message}`);
  return data;
}

// One prescription as the API sends it (docs/api.md).
export type ApiPrescription = {
  id: string;
  issue_date: string;
  patient_age: number;
  follow_up_date: string | null;
  doctor: { id: string; name: string; speciality: string };
  medicines: CheckedMedicine[];
  advice: string[];
};

type PrescriptionRow = Omit<ApiPrescription, "doctor" | "medicines" | "advice"> & {
  doctors: ApiPrescription["doctor"];
  prescription_medicines: CheckedMedicine[];
  prescription_advices: { text: string }[];
};

// For the API: all prescriptions of one patient, from every doctor, newest first.
// Only the columns named here are read, so a username or password hash can't get out.
export async function findAllPrescriptions(patientId: string): Promise<ApiPrescription[]> {
  const { data, error } = await getSupabase()
    .from("prescriptions")
    .select(
      `id, issue_date, patient_age, follow_up_date,
       doctors (id, name, speciality),
       prescription_medicines (name, strength, morning, noon, night, meal_timing, days),
       prescription_advices (text)`,
    )
    .eq("patient_id", patientId)
    .order("issue_date", { ascending: false })
    .order("created_at", { ascending: false })
    .order("position", { referencedTable: "prescription_medicines" })
    .order("position", { referencedTable: "prescription_advices" })
    .abortSignal(AbortSignal.timeout(10_000))
    .overrideTypes<PrescriptionRow[], { merge: false }>();
  if (error) throw new Error(`Could not load the prescriptions: ${error.message}`);

  // Build the API format field by field, so nothing extra can get in.
  return data.map((row) => ({
    id: row.id,
    issue_date: row.issue_date,
    patient_age: row.patient_age,
    follow_up_date: row.follow_up_date,
    doctor: { id: row.doctors.id, name: row.doctors.name, speciality: row.doctors.speciality },
    medicines: row.prescription_medicines.map((medicine) => ({
      name: medicine.name,
      strength: medicine.strength,
      morning: medicine.morning,
      noon: medicine.noon,
      night: medicine.night,
      meal_timing: medicine.meal_timing,
      days: medicine.days,
    })),
    advice: row.prescription_advices.map((advice) => advice.text),
  }));
}
