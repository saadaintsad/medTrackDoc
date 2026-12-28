// Checks and cleans everything typed in the form. The server runs it before saving.
import { formatDate, isRealDate, twoYearsAfter } from "./dates";
import { cleanEmail, cleanPhone } from "./patient-input";

export const MAX_MEDICINES = 30;
export const MAX_ADVICES = 20;
const MAX_NAME = 100;
const MAX_STRENGTH = 50;
const MAX_ADVICE = 300;
const MAX_AGE = 130;
const MAX_DOSE = 10;
const MAX_DAYS = 365;

// What the form sends. Numbers are still text here, exactly as typed.
export type MedicineInput = {
  name: string;
  strength: string;
  morning: string;
  noon: string;
  night: string;
  mealTiming: "" | "before" | "after";
  days: string;
};

export type PrescriptionInput = {
  id: string;
  signature: string;
  issueDate: string;
  patientId: string | null; // the patient the doctor saw, or null for a new patient
  phone: string;
  email: string;
  name: string;
  gender: string;
  age: string;
  medicines: MedicineInput[];
  advices: string[];
  followUpDate: string;
};

// What is saved.
export type CheckedMedicine = {
  name: string;
  strength: string | null;
  morning: number;
  noon: number;
  night: number;
  meal_timing: "before" | "after" | null;
  days: number;
};

export type CheckedPrescription = {
  phone: string | null;
  email: string | null;
  name: string;
  gender: string;
  age: number;
  medicines: CheckedMedicine[];
  advices: string[];
  followUpDate: string | null;
};

// One message per wrong box, for example { "medicines.0.days": "Days: enter ..." }.
export type FormErrors = Record<string, string>;

// A person can send anything to the server, so nothing here trusts the type of a value.
export function readObject(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

// Gives clean text: no line breaks or invisible control characters, no double spaces.
export function readText(value: unknown) {
  if (typeof value !== "string") return "";
  return value.replace(/[\p{Cc}\p{Cs}]/gu, " ").replace(/\s+/g, " ").trim();
}

function readList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

// Digits only, from min to max. Otherwise null.
function readWholeNumber(text: string, min: number, max: number) {
  if (!/^[0-9]{1,3}$/.test(text)) return null;
  const number = Number(text);
  return number >= min && number <= max ? number : null;
}

// 0, 0.5, 1, 1.5 ... up to 10. Otherwise null.
function readDose(text: string) {
  if (!/^[0-9]{1,2}(\.[05])?$/.test(text)) return null;
  const dose = Number(text);
  return dose <= MAX_DOSE ? dose : null;
}

export function checkPrescription(
  input: unknown,
  issueDate: string,
): { errors: FormErrors; prescription: null } | { errors: null; prescription: CheckedPrescription } {
  const form = readObject(input);
  const errors: FormErrors = {};

  // Patient
  const typedPhone = readText(form.phone);
  const typedEmail = readText(form.email);
  const phone = cleanPhone(typedPhone);
  const email = cleanEmail(typedEmail);
  if (!typedPhone && !typedEmail) errors.phone = "Enter a phone number or an email.";
  if (typedPhone && !phone) errors.phone = "Enter a phone number like 01XXXXXXXXX (11 digits).";
  if (typedEmail && !email) errors.email = "Enter an email like name@example.com.";

  const name = readText(form.name);
  const gender = readText(form.gender);
  // A known patient's name and gender come from the database, not from the form.
  if (form.patientId === null) {
    if (!name) errors.name = "Enter the patient's name.";
    else if (name.length > MAX_NAME) errors.name = `Use ${MAX_NAME} letters or fewer.`;
    if (!["Male", "Female", "Other"].includes(gender)) errors.gender = "Choose a gender.";
  }
  const age = readWholeNumber(readText(form.age), 0, MAX_AGE);
  if (age === null) errors.age = `Enter an age from 0 to ${MAX_AGE}.`;

  // Medicines
  const typedMedicines = readList(form.medicines);
  if (typedMedicines.length === 0) errors.medicines = "Add at least one medicine.";
  if (typedMedicines.length > MAX_MEDICINES) {
    errors.medicines = `Use ${MAX_MEDICINES} medicines or fewer.`;
  }
  const medicines = typedMedicines.slice(0, MAX_MEDICINES).map((item, index): CheckedMedicine => {
    const typed = readObject(item);
    const box = `medicines.${index}`;

    const medicineName = readText(typed.name);
    if (!medicineName) errors[`${box}.name`] = "Name: enter the medicine's name.";
    else if (medicineName.length > MAX_NAME) {
      errors[`${box}.name`] = `Name: use ${MAX_NAME} letters or fewer.`;
    }

    const strength = readText(typed.strength);
    if (strength.length > MAX_STRENGTH) {
      errors[`${box}.strength`] = `Strength: use ${MAX_STRENGTH} letters or fewer.`;
    }

    const morning = readDose(readText(typed.morning));
    const noon = readDose(readText(typed.noon));
    const night = readDose(readText(typed.night));
    const doseMessage = `enter 0 to ${MAX_DOSE}, in halves (like 0.5 or 1).`;
    if (morning === null) errors[`${box}.morning`] = `Morning: ${doseMessage}`;
    if (noon === null) errors[`${box}.noon`] = `Noon: ${doseMessage}`;
    if (night === null) errors[`${box}.night`] = `Night: ${doseMessage}`;
    if (morning === 0 && noon === 0 && night === 0) {
      errors[`${box}.doses`] = "Morning, noon and night can't all be 0.";
    }

    // Not choosing is fine. Any other value was not sent by our form.
    const mealTiming = typed.mealTiming;
    if (mealTiming !== "" && mealTiming !== "before" && mealTiming !== "after") {
      errors[`${box}.mealTiming`] = "Before or after meal: choose one, or leave it empty.";
    }

    const days = readWholeNumber(readText(typed.days), 1, MAX_DAYS);
    if (days === null) errors[`${box}.days`] = `Days: enter a whole number from 1 to ${MAX_DAYS}.`;

    return {
      name: medicineName,
      strength: strength || null,
      morning: morning ?? 0,
      noon: noon ?? 0,
      night: night ?? 0,
      meal_timing: mealTiming === "before" || mealTiming === "after" ? mealTiming : null,
      days: days ?? 0,
    };
  });

  // Advice. Empty lines are left out.
  const typedAdvices = readList(form.advices);
  if (typedAdvices.length > MAX_ADVICES) errors.advices = `Use ${MAX_ADVICES} lines or fewer.`;
  const advices = typedAdvices.slice(0, MAX_ADVICES).map((item, index) => {
    const advice = readText(item);
    if (advice.length > MAX_ADVICE) {
      errors[`advices.${index}`] = `Use ${MAX_ADVICE} letters or fewer.`;
    } else if (typeof item !== "string") {
      errors[`advices.${index}`] = "Enter the advice again.";
    }
    return advice;
  });

  // Follow-up date
  const followUpDate = readText(form.followUpDate);
  if (typeof form.followUpDate !== "string" || (followUpDate && !isRealDate(followUpDate))) {
    errors.followUpDate = "Enter a full date, or clear it.";
  } else if (followUpDate && followUpDate <= issueDate) {
    errors.followUpDate = `Choose a date after ${formatDate(issueDate)}.`;
  } else if (followUpDate > twoYearsAfter(issueDate)) {
    errors.followUpDate = "Choose a date within 2 years.";
  }

  if (Object.keys(errors).length > 0 || age === null) return { errors, prescription: null };
  return {
    errors: null,
    prescription: {
      phone,
      email,
      name,
      gender,
      age,
      medicines,
      advices: advices.filter((advice) => advice !== ""),
      followUpDate: followUpDate || null,
    },
  };
}
