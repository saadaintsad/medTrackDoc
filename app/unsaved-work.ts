"use client";
// Warns before the doctor leaves a page with something typed and not saved.

import { useEffect } from "react";

// Remembers it for the Log out button, which is outside the form.
let hasUnsavedWork = false;

export function useUnsavedWarning(isUnsaved: boolean) {
  useEffect(() => {
    if (!isUnsaved) return;
    // The browser shows its own warning on close, reload and Back.
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    hasUnsavedWork = true;
    return () => {
      window.removeEventListener("beforeunload", warn);
      hasUnsavedWork = false;
    };
  }, [isUnsaved]);
}

// True if it is fine to leave: nothing is unsaved, or the doctor says yes.
export function confirmLeaving() {
  return (
    !hasUnsavedWork ||
    window.confirm("This prescription is not saved. If you log out, you will lose it. Log out?")
  );
}
