"use client";
// Runs in the browser: the search boxes, the messages and the patient's details.

import { useActionState, useEffect, useRef } from "react";
import { errorBorder, inputStyle, normalBorder } from "@/app/input-style";
import type { FormErrors } from "@/lib/prescription-input";
import { findPatient, type FindPatientResult } from "./actions";
import { ErrorText, errorProps, labelStyle, LogInAgainLink, sectionStyle } from "./form-parts";

const readOnlyStyle = "bg-background";

export type PatientData = {
  phone: string;
  email: string;
  // The server's last answer. null means: not searched yet, or the phone or email was changed.
  // The patient's details are shown only when this says "new" or "found".
  result: FindPatientResult | null;
  // True after the first new or found patient. From then on the other sections stay visible.
  wasChosen: boolean;
  // Typed for a new patient. Kept while the phone or email is corrected.
  newPatient: { name: string; gender: string; age: string };
  // The age of a known patient. It belongs to that one patient ID and is never used for another.
  knownPatient: { id: string; age: string } | null;
};

export const emptyPatient: PatientData = {
  phone: "",
  email: "",
  result: null,
  wasChosen: false,
  newPatient: { name: "", gender: "", age: "" },
  knownPatient: null,
};

// Puts a search answer from the server into the form's data.
export function addSearchResult(patient: PatientData, result: FindPatientResult): PatientData {
  if (result.status !== "new" && result.status !== "found") return { ...patient, result };
  return {
    ...patient,
    result,
    wasChosen: true,
    // Show the cleaned values, plus the one we already had.
    phone: result.phone ?? "",
    email: result.email ?? "",
    // Searching the same patient again keeps the age the doctor typed.
    knownPatient:
      result.status === "new" || patient.knownPatient?.id === result.patient.id
        ? patient.knownPatient
        : { id: result.patient.id, age: result.latestAge?.toString() ?? "" },
  };
}

type Props = {
  patient: PatientData;
  onChange: (update: (patient: PatientData) => PatientData) => void;
  errors: FormErrors;
  // Removes the red messages of these boxes.
  clearErrors: (...boxes: string[]) => void;
};

export function PatientSection({ patient, onChange, errors, clearErrors }: Props) {
  const { phone, email, result, newPatient, knownPatient } = patient;

  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const ageRef = useRef<HTMLInputElement>(null);

  // Hides the old patient's details, so they never stay next to another phone or email.
  function changeContact(change: { phone: string } | { email: string }) {
    onChange((old) => ({ ...old, ...change, result: null }));
    clearErrors("phone", "email", "name", "gender", "age");
  }

  function changeNewPatient(field: "name" | "gender", value: string) {
    onChange((old) => ({ ...old, newPatient: { ...old.newPatient, [field]: value } }));
    clearErrors(field);
  }

  function changeAge(typed: string) {
    const age = typed.replace(/[^0-9]/g, ""); // keep digits only
    onChange((old) =>
      old.result?.status === "found"
        ? { ...old, knownPatient: { id: old.result.patient.id, age } }
        : { ...old, newPatient: { ...old.newPatient, age } },
    );
    clearErrors("age");
  }

  async function search(formData: FormData) {
    onChange((old) => ({ ...old, result: null }));
    clearErrors("phone", "email", "name", "gender", "age");
    let answer: FindPatientResult;
    try {
      answer = await findPatient(formData);
    } catch {
      // The browser could not reach our own server.
      answer = { status: "no-database" };
    }
    onChange((old) => addSearchResult(old, answer));
  }

  // isPending is true while we wait for the server.
  const [, searchAction, isPending] = useActionState(
    (_previous: null, formData: FormData) => search(formData).then(() => null),
    null,
  );

  const phoneError = errors.phone ?? getPhoneError(result);
  const emailError = errors.email ?? getEmailError(result);

  // After an answer, put the cursor where the doctor needs it next.
  useEffect(() => {
    if (!result) return;
    if (result.status === "new") nameRef.current?.focus();
    else if (result.status === "found") ageRef.current?.focus();
    else if (getEmailError(result) && !getPhoneError(result)) emailRef.current?.focus();
    else phoneRef.current?.focus();
  }, [result]);

  const isNew = result?.status === "new";
  const name = result?.status === "found" ? result.patient.name : newPatient.name;
  const gender = result?.status === "found" ? result.patient.gender : newPatient.gender;
  const age = isNew ? newPatient.age : (knownPatient?.age ?? "");

  return (
    <section className={sectionStyle}>
      <h2 className="text-lg leading-6.5 font-semibold">Patient</h2>

      {/* noValidate: we show our own messages, not the browser's. */}
      <form
        action={searchAction}
        noValidate
        className="mt-4 grid gap-4 md:grid-cols-[1fr_1.4fr_auto] md:items-start lg:grid-cols-[1fr_1fr_auto]"
      >
        <div>
          <label htmlFor="phone" className={labelStyle}>
            Phone number
          </label>
          <input
            ref={phoneRef}
            id="phone"
            name="phone"
            type="tel"
            autoComplete="off"
            placeholder={isNew ? "Optional" : "01XXXXXXXXX"}
            value={phone}
            readOnly={isPending}
            onChange={(event) => {
              changeContact({ phone: event.target.value });
            }}
            aria-invalid={phoneError !== null}
            aria-describedby={phoneError ? "phone-error patient-message" : "patient-message"}
            className={`${inputStyle} placeholder:text-muted ${phoneError ? errorBorder : normalBorder}`}
          />
          {phoneError && (
            <p id="phone-error" className="mt-1.5 text-sm text-danger">
              {phoneError}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="email" className={labelStyle}>
            Email
          </label>
          <input
            ref={emailRef}
            id="email"
            name="email"
            type="email"
            autoComplete="off"
            placeholder={isNew ? "Optional" : "name@example.com"}
            value={email}
            readOnly={isPending}
            onChange={(event) => {
              changeContact({ email: event.target.value });
            }}
            aria-invalid={emailError !== null}
            aria-describedby={emailError ? "email-error patient-message" : "patient-message"}
            className={`${inputStyle} placeholder:text-muted ${emailError ? errorBorder : normalBorder}`}
          />
          {emailError && (
            <p id="email-error" className="mt-1.5 text-sm text-danger">
              {emailError}
            </p>
          )}
        </div>

        {/* On PC the top margin is the height of a label, so the button lines up with the boxes. */}
        <button
          id="find-patient"
          type="submit"
          disabled={isPending}
          className="h-12 cursor-pointer rounded-md border border-accent text-base font-semibold text-accent outline-accent focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default disabled:opacity-70 md:mt-6.5 md:w-33"
        >
          {isPending ? "Searching…" : "Find patient"}
        </button>
      </form>

      {/* role="status": screen readers read the new message aloud. */}
      <div id="patient-message" role="status" className="mt-4">
        <Message result={result} />
      </div>

      {(result?.status === "new" || result?.status === "found") && (
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-[1fr_180px_110px_240px]">
          <div className="col-span-2 lg:col-span-1">
            <label htmlFor="name" className={labelStyle}>
              Name
            </label>
            <input
              ref={nameRef}
              id="name"
              type="text"
              autoComplete="off"
              placeholder="Full name"
              value={name}
              readOnly={!isNew}
              onChange={(event) => changeNewPatient("name", event.target.value)}
              {...errorProps(errors, "name")}
              className={`${inputStyle} placeholder:text-muted ${isNew ? (errors.name ? errorBorder : normalBorder) : readOnlyStyle}`}
            />
            <ErrorText errors={errors} box="name" className="mt-1.5" />
          </div>

          <div>
            <label htmlFor="gender" className={labelStyle}>
              Gender
            </label>
            {isNew ? (
              <div className="relative">
                <select
                  id="gender"
                  autoComplete="off"
                  value={gender}
                  onChange={(event) => changeNewPatient("gender", event.target.value)}
                  {...errorProps(errors, "gender")}
                  className={`${inputStyle} ${errors.gender ? errorBorder : normalBorder} cursor-pointer appearance-none pr-10`}
                >
                  <option value="" disabled>
                    Choose
                  </option>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
                {/* The arrow from the design. Clicks go through it to the list. */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="pointer-events-none absolute top-3.5 right-3.5 size-5 fill-none stroke-current stroke-2"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>
            ) : (
              <input
                id="gender"
                type="text"
                value={gender}
                readOnly
                className={`${inputStyle} ${readOnlyStyle}`}
              />
            )}
            <ErrorText errors={errors} box="gender" className="mt-1.5" />
          </div>

          <div>
            <label htmlFor="age" className={labelStyle}>
              Age
            </label>
            <input
              ref={ageRef}
              id="age"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={3}
              placeholder="Years"
              value={age}
              onChange={(event) => changeAge(event.target.value)}
              {...errorProps(errors, "age")}
              className={`${inputStyle} ${errors.age ? errorBorder : normalBorder} placeholder:text-muted`}
            />
            <ErrorText errors={errors} box="age" className="mt-1.5" />
          </div>

          <div className="col-span-2 lg:col-span-1">
            <label htmlFor="patient-id" className={labelStyle}>
              Patient ID
            </label>
            <input
              id="patient-id"
              type="text"
              value={result.status === "found" ? result.patient.id : "Created when you save"}
              readOnly
              className={`${inputStyle} ${readOnlyStyle}`}
            />
          </div>
        </div>
      )}
    </section>
  );
}

// The red text under the phone box, or null.
function getPhoneError(result: FindPatientResult | null) {
  if (result?.status === "invalid" && result.wrongPhone) {
    return "Enter a phone number like 01XXXXXXXXX (11 digits).";
  }
  if (result?.status === "two-patients") return `Belongs to patient ${result.phoneOwnerId}`;
  if (result?.status === "different-value" && result.field === "phone") {
    return `Patient ${result.patientId} has a different phone number`;
  }
  return null;
}

// The red text under the email box, or null.
function getEmailError(result: FindPatientResult | null) {
  if (result?.status === "invalid" && result.wrongEmail) {
    return "Enter an email like name@example.com.";
  }
  if (result?.status === "two-patients") return `Belongs to patient ${result.emailOwnerId}`;
  if (result?.status === "different-value" && result.field === "email") {
    return `Patient ${result.patientId} has a different email`;
  }
  return null;
}

// The coloured message under the search boxes.
function Message({ result }: { result: FindPatientResult | null }) {
  const boxStyle = "rounded-md px-3.5 py-3.5 text-base";
  const info = `${boxStyle} bg-tint`;
  const success = `${boxStyle} bg-success-tint text-success`;
  const danger = `${boxStyle} bg-danger-tint text-danger`;

  switch (result?.status) {
    case undefined:
      return (
        <p className={info}>
          Enter the patient&apos;s phone number or email. Either one is enough.
        </p>
      );
    case "new":
      return <p className={info}>New patient. Fill in the name, gender and age.</p>;
    case "found":
      return (
        <p className={success}>
          Patient found.{" "}
          {result.latestAge === null ? "Fill in the age." : "Check that the age is still right."}
          {result.toAdd === "phone" &&
            " This phone number will be added when you save the prescription."}
          {result.toAdd === "email" && " This email will be added when you save the prescription."}
        </p>
      );
    case "two-patients":
      return (
        <p className={danger}>
          This phone number and email belong to two different patients. Correct one, or clear one and
          search again.
        </p>
      );
    case "different-value":
      return (
        <p className={danger}>
          {result.field === "email"
            ? `This phone number belongs to patient ${result.patientId}, who has a different email. Correct the email, or clear it and search again.`
            : `This email belongs to patient ${result.patientId}, who has a different phone number. Correct the phone number, or clear it and search again.`}
        </p>
      );
    case "empty":
      return <p className={danger}>Enter a phone number or an email first.</p>;
    case "invalid":
      return <p className={danger}>The search was not done. Correct the phone number or email above.</p>;
    case "logged-out":
      return (
        <p className={danger}>
          Your login has ended. <LogInAgainLink />, then come back here and search again.
        </p>
      );
    case "no-database":
      return (
        <p className={danger}>
          Can&apos;t reach the database. The search was not done. Try again in a moment.
        </p>
      );
  }
}
