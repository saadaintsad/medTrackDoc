"use client"; // Next.js needs error pages to run in the browser.

// Shown when a page fails, for example when the database cannot be reached after login.
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-start px-4 pt-18 md:items-center md:justify-center md:pt-0">
      <h1 className="text-[28px] leading-9 font-semibold">Something went wrong</h1>
      <p className="mt-1 text-base text-muted">
        The page could not be loaded. Check the internet connection and try again.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-5 h-12 cursor-pointer rounded-md bg-accent px-6 text-base font-semibold text-white outline-accent focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        Try again
      </button>
    </main>
  );
}
