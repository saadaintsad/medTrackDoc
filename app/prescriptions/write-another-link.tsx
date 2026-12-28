// A normal link, not Next.js <Link>, on purpose: it loads the page completely new, so the form is
// empty with a new ID, and the browser can warn when the doctor later presses Back.
export function WriteAnotherLink({ label = "Write another", className = "" }) {
  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a
      href="/prescriptions/new"
      className={`h-12 items-center justify-center rounded-md bg-accent px-5 text-base font-semibold text-white outline-accent focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`}
    >
      {label}
    </a>
  );
}
