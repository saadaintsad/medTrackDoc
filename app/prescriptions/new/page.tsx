import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TopBar } from "@/app/top-bar";
import { todayInDhaka } from "@/lib/dates";
import { reservePrescriptionId } from "@/lib/prescriptions";
import { getLoggedInDoctor } from "@/lib/session";
import { PrescriptionForm } from "./prescription-form";

export const metadata: Metadata = {
  title: "Write a prescription · MedTrack",
};

// Protected page. Each time it opens, it reserves a new prescription ID.
export default async function NewPrescriptionPage() {
  // Checked on the server before anything is sent to the browser.
  const doctor = await getLoggedInDoctor();
  if (!doctor) redirect("/");

  const reservation = await reservePrescriptionId(doctor.id);

  return (
    <>
      <TopBar doctorName={doctor.name} />
      <main className="mx-auto max-w-304 px-4 pt-6 pb-8 md:px-12 md:pt-8 md:pb-14">
        <h1 className="text-[28px] leading-9 font-semibold">Write a prescription</h1>

        {/* Phone: no card. PC: a white card. */}
        <div className="mt-6 md:mt-5 md:rounded-lg md:border md:border-line md:bg-surface md:p-10">
          {/* A new key makes React start with an empty form. */}
          <PrescriptionForm
            key={reservation.id}
            doctor={doctor}
            prescriptionId={reservation.id}
            signature={reservation.signature}
            firstIssueDate={todayInDhaka()}
          />
        </div>
      </main>
    </>
  );
}
