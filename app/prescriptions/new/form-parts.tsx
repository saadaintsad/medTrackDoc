// Small parts used by more than one section of the form.
import type { FormErrors } from "@/lib/prescription-input";

export const sectionStyle = "mt-6 border-t border-line pt-6 md:mt-7 md:pt-7";
export const labelStyle = "block text-sm font-medium";
// The blue text buttons: Remove, + Add medicine, + Add advice.
export const textButtonStyle =
  "cursor-pointer rounded-md text-accent outline-accent focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default disabled:opacity-70";

// "medicines.0.name" becomes "medicines-0-name-error", the id of its message.
export function errorId(box: string) {
  return `${box.replaceAll(".", "-")}-error`;
}

// Marks a box as wrong and connects it to its message, for screen readers.
export function errorProps(errors: FormErrors, ...boxes: string[]) {
  const wrong = boxes.filter((box) => errors[box]);
  return {
    "aria-invalid": wrong.length > 0,
    "aria-describedby": wrong.map(errorId).join(" ") || undefined,
  };
}

// The red text for one box. Shows nothing if the box is right.
export function ErrorText({
  errors,
  box,
  className = "",
}: {
  errors: FormErrors;
  box: string;
  className?: string;
}) {
  if (!errors[box]) return null;
  return (
    <p id={errorId(box)} className={`text-sm text-danger ${className}`}>
      {errors[box]}
    </p>
  );
}

// Opens in a new tab, so the form in this tab is not lost.
export function LogInAgainLink() {
  return (
    <a
      href="/"
      target="_blank"
      className="font-medium underline underline-offset-2 outline-accent focus-visible:outline-2"
    >
      Log in again (opens a new tab)
    </a>
  );
}
