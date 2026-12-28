"use client";
// The next visit date. The browser's own date picker does the work.

import { useState } from "react";
import { errorBorder, inputStyle, normalBorder } from "@/app/input-style";
import { formatDate, nextDay } from "@/lib/dates";
import type { FormErrors } from "@/lib/prescription-input";
import { ErrorText, errorProps, labelStyle, sectionStyle } from "./form-parts";

// Sent instead of a date when only a part was typed, so the server refuses it.
export const INCOMPLETE_DATE = "incomplete";

type Props = {
  date: string;
  onChange: (date: string) => void;
  issueDate: string;
  errors: FormErrors;
};

export function FollowUpSection({ date, onChange, issueDate, errors }: Props) {
  const [isFocused, setIsFocused] = useState(false);
  const isIncomplete = date === INCOMPLETE_DATE;

  return (
    <section className={sectionStyle}>
      <h2 className="text-lg leading-6.5 font-semibold">Follow-up</h2>

      <label htmlFor="follow-up" className={`mt-3 ${labelStyle}`}>
        Next visit date (optional)
      </label>
      <div className="relative md:w-70">
        <input
          id="follow-up"
          type="date"
          min={nextDay(issueDate)}
          value={isIncomplete ? "" : date}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={(event) => {
            setIsFocused(false);
            // badInput: only a part of the date was typed. The browser gives "" then.
            const isPartDate = event.target.validity.badInput;
            // Only when it changed, because onChange also removes the red message.
            if (isPartDate !== isIncomplete) {
              onChange(isPartDate ? INCOMPLETE_DATE : event.target.value);
            }
          }}
          {...errorProps(errors, "followUpDate")}
          className={`${inputStyle} ${errors.followUpDate ? errorBorder : normalBorder} bg-surface [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0`}
        />
        {/* Browsers show dates in their own way. When the box is not in use, this text covers
            it, so the date looks like the design. Clicks go through to the box. */}
        {!isFocused && !isIncomplete && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0.5 right-11 left-3 flex items-center bg-surface pl-0.75 text-base"
          >
            {date ? formatDate(date) : "Choose a date"}
          </span>
        )}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute top-3.5 right-3.5 size-5 fill-none stroke-muted stroke-2"
        >
          <path d="M4 6h16v14H4zM4 10.5h16M8 3v5M16 3v5" />
        </svg>
      </div>
      <ErrorText errors={errors} box="followUpDate" className="mt-1.5" />
    </section>
  );
}
