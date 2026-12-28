import { logout } from "./actions";

// The dark bar on every page after login. On a phone it hides the subtitle and the name.
export function TopBar({ doctorName }: { doctorName: string }) {
  return (
    <header className="flex h-14 items-center bg-ink px-4 text-sm text-white md:h-16 md:px-12">
      <span className="text-base font-semibold md:text-lg">MedTrack</span>
      <span className="ml-3 hidden text-line md:inline">Doctor website · NHN simulator</span>
      <span className="ml-auto hidden font-medium md:inline">{doctorName}</span>
      <form action={logout} className="ml-auto md:ml-4">
        {/* The padding makes the button easier to tap. -mr-2 keeps the text in line with the edge. */}
        <button
          type="submit"
          className="-mr-2 cursor-pointer rounded-md px-2 py-3 font-medium underline underline-offset-2 outline-white focus-visible:outline-2"
        >
          Log out
        </button>
      </form>
    </header>
  );
}
