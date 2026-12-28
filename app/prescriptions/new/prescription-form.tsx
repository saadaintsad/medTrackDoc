"use client";
// Holds everything the doctor types, and saves it. What is typed stays here until it is saved,
// so an error, a lost connection or an ended login does not remove it.

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useUnsavedWarning } from "@/app/unsaved-work";
import { formatDate } from "@/lib/dates";
import type { FormErrors } from "@/lib/prescription-input";
import type { Doctor } from "@/lib/session";
import { PrescriptionHeader } from "../prescription-header";
import { savePrescription, type SaveResult } from "./actions";
import { AdviceSection, type AdviceRow } from "./advice-section";
import { FollowUpSection } from "./follow-up-section";
import { LogInAgainLink, sectionStyle } from "./form-parts";
import { emptyMedicine, MedicinesSection, type MedicineRow } from "./medicines-section";
import { addSearchResult, emptyPatient, PatientSection } from "./patient-section";

type SaveAnswer = SaveResult | { status: "not-searched" };

type Props = {
  doctor: Doctor;
  prescriptionId: string;
  signature: string;
  firstIssueDate: string;
};

export function PrescriptionForm({ doctor, prescriptionId, signature, firstIssueDate }: Props) {
  const router = useRouter();
  const [issueDate, setIssueDate] = useState(firstIssueDate);
  const [patient, setPatient] = useState(emptyPatient);
  const [medicines, setMedicines] = useState<MedicineRow[]>([{ ...emptyMedicine, key: 0 }]);
  const [advices, setAdvices] = useState<AdviceRow[]>([{ key: 0, text: "" }]);
  const [followUpDate, setFollowUpDate] = useState("");

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  // The last answer after pressing Save.
  const [answer, setAnswer] = useState<SaveAnswer | null>(null);
  const saveButtonRef = useRef<HTMLButtonElement>(null);

  // "Correct the boxes marked in red" goes away when no box is red any more.
  const isCorrected = answer?.status === "invalid" && Object.keys(errors).length === 0;
  const isSaved = answer?.status === "saved" || answer?.status === "already-saved";
  const hasTyped =
    patient.phone !== "" ||
    patient.email !== "" ||
    Object.values(patient.newPatient).some((value) => value !== "") ||
    medicines.length > 1 ||
    Object.entries(emptyMedicine).some(
      ([field, value]) => medicines[0][field as keyof typeof emptyMedicine] !== value,
    ) ||
    advices.some((advice) => advice.text !== "") ||
    followUpDate !== "";
  useUnsavedWarning(hasTyped && !isSaved);

  // Runs after the new screen is drawn, so the browser no longer warns about leaving.
  useEffect(() => {
    // "replace": the Back button does not return to this finished form.
    if (answer?.status === "saved") router.replace(`/prescriptions/${answer.id}`);
  }, [answer, router]);

  // After a failed save, put the cursor where the doctor needs it next.
  useEffect(() => {
    if (!answer || answer.status === "saved") return;
    if (answer.status === "patient-changed") return; // the Patient section does it
    if (answer.status === "not-searched") {
      document.getElementById("find-patient")?.focus();
    } else if (answer.status === "invalid") {
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    } else {
      saveButtonRef.current?.focus();
    }
  }, [answer]);

  // clearErrors("medicines") also removes "medicines.0.name" and all others inside it.
  function clearErrors(...boxes: string[]) {
    setErrors((old) =>
      Object.fromEntries(
        Object.entries(old).filter(
          ([key]) => !boxes.some((box) => key === box || key.startsWith(`${box}.`)),
        ),
      ),
    );
  }

  async function save() {
    const { result, newPatient, knownPatient } = patient;
    if (result?.status !== "new" && result?.status !== "found") {
      setAnswer({ status: "not-searched" });
      return;
    }
    const isNew = result.status === "new";

    setIsSaving(true);
    setAnswer(null);
    setErrors({});
    let newAnswer: SaveResult;
    try {
      newAnswer = await savePrescription({
        id: prescriptionId,
        signature,
        issueDate,
        patientId: isNew ? null : result.patient.id,
        phone: patient.phone,
        email: patient.email,
        name: newPatient.name,
        gender: newPatient.gender,
        age: isNew ? newPatient.age : (knownPatient?.age ?? ""),
        medicines: medicines.map((row) => ({
          name: row.name,
          strength: row.strength,
          morning: row.morning,
          noon: row.noon,
          night: row.night,
          mealTiming: row.mealTiming,
          days: row.days,
        })),
        advices: advices.map((row) => row.text),
        followUpDate,
      });
    } catch {
      // The browser could not reach our own server, or its answer was lost on the way.
      newAnswer = { status: "no-answer" };
    }

    if (newAnswer.status === "invalid") setErrors(newAnswer.errors);
    if (newAnswer.status === "date-changed") setIssueDate(newAnswer.today);
    if (newAnswer.status === "patient-changed") {
      const { search } = newAnswer;
      setPatient((old) => addSearchResult(old, search));
    }
    setAnswer(newAnswer);
    // After a save the button stays off until the saved page opens.
    if (newAnswer.status !== "saved") setIsSaving(false);
  }

  return (
    // A disabled fieldset switches off everything inside it.
    <fieldset disabled={isSaving} aria-busy={isSaving} className="min-w-0">
      <PrescriptionHeader doctor={doctor} prescriptionId={prescriptionId} issueDate={issueDate} />

      <PatientSection
        patient={patient}
        onChange={setPatient}
        errors={errors}
        clearErrors={clearErrors}
      />

      {patient.wasChosen && (
        <>
          <MedicinesSection
            medicines={medicines}
            onChange={setMedicines}
            errors={errors}
            clearErrors={clearErrors}
          />
          <AdviceSection
            advices={advices}
            onChange={setAdvices}
            errors={errors}
            clearErrors={clearErrors}
          />
          <FollowUpSection
            date={followUpDate}
            onChange={(date) => {
              setFollowUpDate(date);
              clearErrors("followUpDate");
            }}
            issueDate={issueDate}
            errors={errors}
          />

          {/* Not a <form>, so Enter in a box cannot save by accident. */}
          <div className={sectionStyle}>
            {/* role="alert": screen readers read a new message aloud at once. */}
            <div role="alert">
              <SaveMessage answer={isCorrected ? null : answer} doctorName={doctor.name} />
            </div>
            <div className="md:flex md:items-center md:justify-between md:gap-8">
              <p className="text-base text-muted">
                Check it first. A saved prescription can&apos;t be changed.
              </p>
              <button
                ref={saveButtonRef}
                type="button"
                onClick={save}
                className="mt-3 h-12 w-full shrink-0 cursor-pointer rounded-md bg-accent text-base font-semibold text-white outline-accent focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default disabled:opacity-70 md:mt-0 md:w-42.5"
              >
                {isSaving ? "Saving…" : "Save prescription"}
              </button>
            </div>
          </div>
        </>
      )}
    </fieldset>
  );
}

// The coloured message above the Save button.
function SaveMessage({ answer, doctorName }: { answer: SaveAnswer | null; doctorName: string }) {
  if (!answer || answer.status === "saved") return null;

  // Only "already-saved" is left with an ID.
  if ("id" in answer) {
    return (
      <p className="mb-5 rounded-md bg-tint px-3.5 py-3.5 text-base">
        This prescription was already saved the first time. Anything you changed after that was not
        saved.{" "}
        <a
          href={`/prescriptions/${answer.id}`}
          className="font-medium text-accent underline underline-offset-2 outline-accent focus-visible:outline-2"
        >
          Open the saved prescription
        </a>
      </p>
    );
  }
  return (
    <p className="mb-5 rounded-md bg-danger-tint px-3.5 py-3.5 text-base text-danger">
      <ProblemText answer={answer} doctorName={doctorName} />
    </p>
  );
}

function ProblemText({
  answer,
  doctorName,
}: {
  answer: Exclude<SaveAnswer, { id: string }>;
  doctorName: string;
}) {
  switch (answer.status) {
    case "not-searched":
      return "Not saved. Press Find patient first, so the patient is checked.";
    case "invalid":
      return "Not saved. Correct the boxes marked in red.";
    case "patient-changed":
      return "Not saved. The patient's record has just changed. Check the Patient section, then save again.";
    case "date-changed":
      return `Not saved. A new day has started, so the issuing date is now ${formatDate(answer.today)}. Check it, then save again.`;
    case "logged-out":
      return (
        <>
          Not saved. Your login has ended. <LogInAgainLink />, then come back here and save again.
        </>
      );
    case "wrong-id":
      return (
        <>
          Not saved. This form was opened by {doctorName}, but another doctor is logged in now. Log
          out in another tab, log in as {doctorName}, then come back here and save again.
        </>
      );
    case "no-answer":
      return "Can't reach the database, so we can't tell if it was saved. Press Save again in a moment. It can't be saved twice.";
  }
}
