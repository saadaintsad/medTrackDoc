"use client";
// Phone: each medicine is a card. Wide screen (xl, 1280px): each medicine is one row.

import { Fragment } from "react";
import { flushSync } from "react-dom";
import { errorBorder, inputStyle, normalBorder } from "@/app/input-style";
import { MAX_MEDICINES, type FormErrors, type MedicineInput } from "@/lib/prescription-input";
import { ErrorText, errorProps, labelStyle, sectionStyle, textButtonStyle } from "./form-parts";

// The key tells React which row is which when one is removed.
export type MedicineRow = MedicineInput & { key: number };

export const emptyMedicine: MedicineInput = {
  name: "",
  strength: "",
  morning: "0",
  noon: "0",
  night: "0",
  mealTiming: "",
  days: "",
};

const doseTimes = [
  { field: "morning", label: "Morning" },
  { field: "noon", label: "Noon" },
  { field: "night", label: "Night" },
] as const;

// Two buttons that look like one box.
const mealTimings = [
  { value: "before", label: "Before", corners: "rounded-l-md border-y border-l" },
  { value: "after", label: "After", corners: "rounded-r-md border-y border-r" },
] as const;

type Props = {
  medicines: MedicineRow[];
  onChange: (medicines: MedicineRow[]) => void;
  errors: FormErrors;
  // Removes the red messages of these boxes.
  clearErrors: (...boxes: string[]) => void;
};

// Number, medicine, strength, doses, meal, days, Remove.
const rowColumns = "xl:grid-cols-[1rem_1fr_7rem_12rem_12.25rem_4.5rem_auto] xl:gap-x-4";
// In a row the column titles are at the top, so the labels are only for screen readers.
const rowLabelStyle = `${labelStyle} xl:sr-only`;
const rowInputStyle = `${inputStyle} xl:mt-0`;
const doseStyle = `${inputStyle} px-0! text-center text-xl! font-semibold xl:mt-0`;
// In a row the messages go under the whole row.
const rowErrorStyle = "col-span-2 -mt-2.5 xl:order-last xl:col-span-6 xl:col-start-2 xl:mt-0";

export function MedicinesSection({ medicines, onChange, errors, clearErrors }: Props) {
  function add() {
    const key = Math.max(...medicines.map((medicine) => medicine.key)) + 1;
    // flushSync draws the new row now, so the cursor can go into it.
    flushSync(() => onChange([...medicines, { ...emptyMedicine, key }]));
    document.getElementById(`medicine-${medicines.length}-name`)?.focus();
  }

  function remove(index: number) {
    // The messages belong to row numbers, and those change now. Save checks everything again.
    clearErrors("medicines");
    if (medicines.length === 1) {
      onChange([{ ...emptyMedicine, key: medicines[0].key + 1 }]);
      document.getElementById("add-medicine")?.focus();
      return;
    }
    onChange(medicines.filter((_, i) => i !== index));
    document.getElementById("add-medicine")?.focus();
  }

  function change(index: number, field: keyof MedicineInput, value: string) {
    onChange(medicines.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
    clearErrors(`medicines.${index}.${field}`);
    if (field === "morning" || field === "noon" || field === "night") {
      clearErrors(`medicines.${index}.doses`);
    }
  }

  return (
    <section className={sectionStyle}>
      <h2 className="text-lg leading-6.5 font-semibold">Medicines</h2>

      <div
        aria-hidden="true"
        className={`mt-3 hidden text-sm font-medium text-muted xl:grid ${rowColumns}`}
      >
        <span className="col-start-2">Medicine</span>
        <span>Strength</span>
        <span>Morning + Noon + Night</span>
        <span>Before or after meal</span>
        <span>Days</span>
        {/* Keeps the last column as wide as in the rows below. */}
        <span className="invisible">Remove</span>
      </div>

      <div className="mt-3 grid gap-4 xl:gap-3">
        {medicines.map((medicine, index) => (
          <MedicineFields
            key={medicine.key}
            medicine={medicine}
            index={index}
            errors={errors}
            onChange={(field, value) => change(index, field, value)}
            onRemove={() => remove(index)}
          />
        ))}
      </div>
      <ErrorText errors={errors} box="medicines" className="mt-3" />

      <button
        id="add-medicine"
        type="button"
        onClick={add}
        disabled={medicines.length >= MAX_MEDICINES}
        className={`mt-3 py-3 text-base font-semibold ${textButtonStyle}`}
      >
        + Add medicine
      </button>
    </section>
  );
}

function MedicineFields({
  medicine,
  index,
  errors,
  onChange,
  onRemove,
}: {
  medicine: MedicineInput;
  index: number;
  errors: FormErrors;
  onChange: (field: keyof MedicineInput, value: string) => void;
  onRemove: () => void;
}) {
  const id = `medicine-${index}`;
  const box = `medicines.${index}`;
  const border = (field: string) => (errors[`${box}.${field}`] ? errorBorder : normalBorder);

  // The code follows the order of the row. The order-... classes move the parts in the card.
  return (
    <div
      role="group"
      aria-label={`Medicine ${index + 1}`}
      className={`grid grid-cols-2 gap-4 rounded-lg border border-line p-4 xl:items-center xl:gap-y-1.5 xl:rounded-none xl:border-0 xl:p-0 ${rowColumns}`}
    >
      <p className="order-1 text-base font-semibold xl:order-none xl:font-normal xl:text-muted">
        <span className="xl:hidden">Medicine </span>
        {index + 1}
      </p>

      <div className="order-3 col-span-2 xl:order-none xl:col-span-1">
        <label htmlFor={`${id}-name`} className={rowLabelStyle}>
          Name
        </label>
        <input
          id={`${id}-name`}
          type="text"
          autoComplete="off"
          value={medicine.name}
          onChange={(event) => onChange("name", event.target.value)}
          {...errorProps(errors, `${box}.name`)}
          className={`${rowInputStyle} ${border("name")}`}
        />
      </div>
      <ErrorText errors={errors} box={`${box}.name`} className={`order-3 ${rowErrorStyle}`} />

      <div className="order-4 xl:order-none">
        <label htmlFor={`${id}-strength`} className={rowLabelStyle}>
          Strength
        </label>
        <input
          id={`${id}-strength`}
          type="text"
          autoComplete="off"
          value={medicine.strength}
          onChange={(event) => onChange("strength", event.target.value)}
          {...errorProps(errors, `${box}.strength`)}
          className={`${rowInputStyle} ${border("strength")}`}
        />
      </div>
      <ErrorText errors={errors} box={`${box}.strength`} className={`order-5 ${rowErrorStyle}`} />

      <div className="order-6 col-span-2 flex items-end xl:order-none xl:col-span-1">
        {doseTimes.map(({ field, label }, i) => (
          <Fragment key={field}>
            {i > 0 && (
              <span
                aria-hidden="true"
                className="flex h-12 w-7.5 shrink-0 items-center justify-center text-xl font-semibold text-muted xl:w-6"
              >
                +
              </span>
            )}
            <div className="min-w-0 flex-1">
              <label htmlFor={`${id}-${field}`} className={rowLabelStyle}>
                {label}
              </label>
              <input
                id={`${id}-${field}`}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                maxLength={4}
                value={medicine[field]}
                // Selects the 0, so typing replaces it.
                onFocus={(event) => event.target.select()}
                onChange={(event) => onChange(field, event.target.value)}
                {...errorProps(errors, `${box}.${field}`, `${box}.doses`)}
                className={`${doseStyle} ${errors[`${box}.doses`] ? errorBorder : border(field)}`}
              />
            </div>
          </Fragment>
        ))}
      </div>
      {["morning", "noon", "night", "doses"].map((field) => (
        <ErrorText
          key={field}
          errors={errors}
          box={`${box}.${field}`}
          className={`order-6 ${rowErrorStyle}`}
        />
      ))}

      <div className="order-7 col-span-2 xl:order-none xl:col-span-1">
        <p id={`${id}-meal`} className={rowLabelStyle}>
          Before or after meal
        </p>
        <div role="group" aria-labelledby={`${id}-meal`} className="mt-1.5 flex h-12 xl:mt-0">
          {mealTimings.map(({ value, label, corners }) => {
            const isChosen = medicine.mealTiming === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={isChosen}
                // Pressing the chosen one again clears it.
                onClick={() => onChange("mealTiming", isChosen ? "" : value)}
                className={`flex-1 cursor-pointer border-border text-base outline-accent focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default ${corners} ${
                  isChosen ? "bg-accent font-semibold text-white" : "bg-surface"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
      <ErrorText errors={errors} box={`${box}.mealTiming`} className={`order-7 ${rowErrorStyle}`} />

      <div className="order-4 xl:order-none">
        <label htmlFor={`${id}-days`} className={rowLabelStyle}>
          Days
        </label>
        <input
          id={`${id}-days`}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={3}
          value={medicine.days}
          // Keep digits only.
          onChange={(event) => onChange("days", event.target.value.replace(/[^0-9]/g, ""))}
          {...errorProps(errors, `${box}.days`)}
          className={`${rowInputStyle} xl:text-center ${border("days")}`}
        />
      </div>
      <ErrorText errors={errors} box={`${box}.days`} className={`order-5 ${rowErrorStyle}`} />

      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove medicine ${index + 1}`}
        className={`order-2 -my-3 justify-self-end py-3 text-sm font-medium xl:order-none xl:my-0 ${textButtonStyle}`}
      >
        Remove
      </button>
    </div>
  );
}
