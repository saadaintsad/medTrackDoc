"use client";
// Advice lines. Empty lines are not saved.

import { flushSync } from "react-dom";
import { errorBorder, inputStyle, normalBorder } from "@/app/input-style";
import { MAX_ADVICES, type FormErrors } from "@/lib/prescription-input";
import { ErrorText, errorProps, labelStyle, sectionStyle, textButtonStyle } from "./form-parts";

// The key tells React which line is which when one is removed.
export type AdviceRow = { key: number; text: string };

type Props = {
  advices: AdviceRow[];
  onChange: (advices: AdviceRow[]) => void;
  errors: FormErrors;
  // Removes the red messages of these boxes.
  clearErrors: (...boxes: string[]) => void;
};

export function AdviceSection({ advices, onChange, errors, clearErrors }: Props) {
  function add() {
    const key = Math.max(...advices.map((advice) => advice.key)) + 1;
    // flushSync draws the new line now, so the cursor can go into it.
    flushSync(() => onChange([...advices, { key, text: "" }]));
    document.getElementById(`advice-${advices.length}`)?.focus();
  }

  function remove(index: number) {
    clearErrors("advices");
    onChange(advices.filter((_, i) => i !== index));
    document.getElementById("add-advice")?.focus();
  }

  function change(index: number, text: string) {
    clearErrors(`advices.${index}`);
    onChange(advices.map((row, i) => (i === index ? { ...row, text } : row)));
  }

  return (
    <section className={sectionStyle}>
      <h2 className="text-lg leading-6.5 font-semibold">Advice</h2>

      <div className="mt-3 grid gap-3">
        {advices.map((advice, index) => {
          const box = `advices.${index}`;
          return (
            <div key={advice.key}>
              <div className="flex justify-between">
                <label htmlFor={`advice-${index}`} className={labelStyle}>
                  Advice {index + 1}
                </label>
                {advices.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    aria-label={`Remove advice ${index + 1}`}
                    className={`-mx-2 -mt-3 -mb-1.5 px-2 pt-3 pb-1.5 text-sm font-medium ${textButtonStyle}`}
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                id={`advice-${index}`}
                type="text"
                autoComplete="off"
                placeholder={index === 0 ? "For example: Drink plenty of water" : undefined}
                value={advice.text}
                onChange={(event) => change(index, event.target.value)}
                {...errorProps(errors, box)}
                className={`${inputStyle} placeholder:text-muted ${errors[box] ? errorBorder : normalBorder}`}
              />
              <ErrorText errors={errors} box={box} className="mt-1.5" />
            </div>
          );
        })}
      </div>
      <ErrorText errors={errors} box="advices" className="mt-3" />

      <button
        id="add-advice"
        type="button"
        onClick={add}
        disabled={advices.length >= MAX_ADVICES}
        className={`mt-3 py-3 text-base font-semibold ${textButtonStyle}`}
      >
        + Add advice
      </button>
    </section>
  );
}
