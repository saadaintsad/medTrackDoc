// Placeholder home page for Phase 1.
// Phone: text at the top left. PC (md and wider): text in the centre.
export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col px-4 pt-18 md:items-center md:justify-center md:pt-0">
      <h1 className="text-[28px] leading-9 font-semibold">MedTrack</h1>
      <p className="mt-1 text-base text-muted">
        Doctor website · NHN simulator
      </p>
    </main>
  );
}
