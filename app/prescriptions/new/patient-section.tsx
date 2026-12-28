"use client";
// Runs in the browser: the search boxes, the messages and the patient's details.

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { errorBorder, inputStyle, normalBorder } from "@/app/input-style";
import { findPatient, type FindPatientResult } from "./actions";

const labelStyle = "block text-sm font-medium";
const readOnlyStyle = "bg-background";
const emptyDetails = { name: "", gender: "", age: "" };

export function PatientSection() {
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  // The server's last answer. null means: not searched yet, or the phone or email was changed.
  const [result, setResult] = useState<FindPatientResult | null>(null);
  // Phase 5 saves these together with the patient in `result`.
  const [details, setDetails] = useState(emptyDetails);

  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const ageRef = useRef<HTMLInputElement>(null);

  // Removes everything we know about the patient, so old details never stay on the screen.
  function clearPatient() {
    setResult(null);
    setDetails(emptyDetails);
  }

  async function search(formData: FormData) {
    clearPatient();
    let answer: FindPatientResult;
    try {
      answer = await findPatient(formData);
    } catch {
      // The browser could not reach our own server.
      answer = { status: "no-database" };
    }

    if (answer.status === "new" || answer.status === "found") {
      // Show the cleaned values, plus the one we already had.
      setPhone(answer.phone ?? "");
      setEmail(answer.email ?? "");
    }
    if (answer.status === "found") {
      const { patient, latestAge } = answer;
      setDetails({ name: patient.name, gender: patient.gender, age: latestAge?.toString() ?? "" });
    }
    setResult(answer);
  }

  // isPending is true while we wait for the server.
  const [, searchAction, isPending] = useActionState(
    (_previous: null, formData: FormData) => search(formData).then(() => null),
    null,
  );

  const phoneError = getPhoneError(result);
  const emailError = getEmailError(result);

  // After an answer, put the cursor where the doctor needs it next.
  useEffect(() => {
    if (!result) return;
    if (result.status === "new") nameRef.current?.focus();
    else if (result.status === "found") ageRef.current?.focus();
    else if (getEmailError(result) && !getPhoneError(result)) emailRef.current?.focus();
    else phoneRef.current?.focus();
  }, [result]);

  const isNew = result?.status === "new";

  return (
    <section className="mt-6 border-t border-line pt-6 md:mt-7 md:pt-7">
      <h2 className="text-lg leading-6.5 font-semibold">Patient</h2>

      {/* noValidate: we show our own messages, not the browser's. */}
      <form
        action={searchAction}
        noValidate
        className="mt-4 grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-start"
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
              setPhone(event.target.value);
              clearPatient();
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
              setEmail(event.target.value);
              clearPatient();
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
              value={details.name}
              readOnly={!isNew}
              onChange={(event) => setDetails({ ...details, name: event.target.value })}
              className={`${inputStyle} placeholder:text-muted ${isNew ? normalBorder : readOnlyStyle}`}
            />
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
                  value={details.gender}
                  onChange={(event) => setDetails({ ...details, gender: event.target.value })}
                  className={`${inputStyle} ${normalBorder} cursor-pointer appearance-none pr-10`}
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
                value={details.gender}
                readOnly
                className={`${inputStyle} ${readOnlyStyle}`}
              />
            )}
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
              value={details.age}
              // Keep digits only.
              onChange={(event) =>
                setDetails({ ...details, age: event.target.value.replace(/[^0-9]/g, "") })
              }
              className={`${inputStyle} ${normalBorder} placeholder:text-muted`}
            />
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
          Your login has ended.{" "}
          <Link href="/" className="font-medium underline underline-offset-2 outline-accent focus-visible:outline-2">
            Log in again
          </Link>
          .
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
