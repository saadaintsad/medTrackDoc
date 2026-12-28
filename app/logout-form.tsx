"use client";
// Runs in the browser, because it may have to ask first.

import { logout } from "./actions";
import { confirmLeaving } from "./unsaved-work";

export function LogoutForm() {
  return (
    <form
      action={logout}
      onSubmit={(event) => {
        // preventDefault stops the log out.
        if (!confirmLeaving()) event.preventDefault();
      }}
      className="ml-auto md:ml-4"
    >
      {/* The padding makes the button easier to tap. -mr-2 keeps the text in line with the edge. */}
      <button
        type="submit"
        className="-mr-2 cursor-pointer rounded-md px-2 py-3 font-medium underline underline-offset-2 outline-white focus-visible:outline-2"
      >
        Log out
      </button>
    </form>
  );
}
