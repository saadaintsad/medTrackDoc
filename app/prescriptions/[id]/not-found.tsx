import { WriteAnotherLink } from "../write-another-link";

// Shown when the ID does not exist, or another doctor wrote it.
export default function PrescriptionNotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-start px-4 pt-18 md:items-center md:justify-center md:pt-0">
      <h1 className="text-[28px] leading-9 font-semibold">Prescription not found</h1>
      <p className="mt-1 text-base text-muted">
        Check the ID. You can open only the prescriptions you wrote.
      </p>
      <WriteAnotherLink label="Write a prescription" className="mt-5 flex" />
    </main>
  );
}
