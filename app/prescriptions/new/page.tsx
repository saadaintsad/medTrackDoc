import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TopBar } from "@/app/top-bar";
import { getLoggedInDoctor } from "@/lib/session";
import { PatientSection } from "./patient-section";

export const metadata: Metadata = {
  title: "Write a prescription · MedTrack",
};

// Protected page. Medicines, advice and follow-up are added in Phase 5.
export default async function NewPrescriptionPage() {
  // Checked on the server before anything is sent to the browser.
  const doctor = await getLoggedInDoctor();
  if (!doctor) redirect("/");

  return (
    <>
      <TopBar doctorName={doctor.name} />
      <main className="mx-auto max-w-304 px-4 pt-6 pb-8 md:px-12 md:pt-8">
        <h1 className="text-[28px] leading-9 font-semibold">Write a prescription</h1>

        {/* Phone: no card. PC: a white card. */}
        <div className="mt-6 md:mt-5 md:rounded-lg md:border md:border-line md:bg-surface md:p-10">
          <h2 className="text-lg leading-6.5 font-semibold">{doctor.name}</h2>
          <p className="mt-0.5 text-base">{doctor.degrees}</p>
          <p className="mt-0.5 text-sm text-muted">
            {doctor.speciality} · {doctor.workplace}
          </p>
          <PatientSection />
        </div>
      </main>
    </>
  );
}
