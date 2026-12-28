import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TopBar } from "@/app/top-bar";
import { formatDate } from "@/lib/dates";
import { findPrescription, type SavedPrescription } from "@/lib/prescriptions";
import { getLoggedInDoctor } from "@/lib/session";
import { Fact, PrescriptionHeader } from "../prescription-header";
import { WriteAnotherLink } from "../write-another-link";

export const metadata: Metadata = {
  title: "Prescription saved · MedTrack",
};

const sectionStyle = "mt-6 border-t border-line pt-6 md:mt-7 md:pt-7";

// Protected page: a saved prescription, read only. Only the doctor who wrote it can open it.
export default async function SavedPrescriptionPage({ params }: PageProps<"/prescriptions/[id]">) {
  const doctor = await getLoggedInDoctor();
  if (!doctor) redirect("/");

  const { id } = await params;
  const prescription = await findPrescription(id, doctor.id);
  // The same page for "does not exist" and "belongs to another doctor", so nothing is given away.
  if (!prescription) notFound();

  const patient = prescription.patients;
  const medicines = prescription.prescription_medicines;
  const advices = prescription.prescription_advices;

  return (
    <>
      <TopBar doctorName={doctor.name} />
      <main className="mx-auto max-w-244 px-4 pt-6 pb-8 md:px-12 md:pt-8 md:pb-14">
        <div className="md:flex md:items-end md:justify-between">
          <h1 className="text-[28px] leading-9 font-semibold">Prescription saved</h1>
          {/* PC: at the top. Phone: at the bottom of the page. */}
          <WriteAnotherLink className="hidden md:flex" />
        </div>
        <p className="mt-5 rounded-md bg-success-tint px-3.5 py-3.5 text-base text-success">
          The patient can now see it in the MedTrack app after logging in with this phone number or
          email.
        </p>

        <div className="mt-6 md:mt-5 md:rounded-lg md:border md:border-line md:bg-surface md:p-12">
          <PrescriptionHeader
            doctor={doctor}
            prescriptionId={prescription.id}
            issueDate={prescription.issue_date}
          />

          {/* The order-... classes give the phone its own order: Patient ID comes second. */}
          <dl className={`${sectionStyle} grid grid-cols-2 gap-4 md:grid-cols-3`}>
            <Fact label="Patient name" value={patient.name} />
            <Fact label="Gender" value={patient.gender} className="order-2 md:order-none" />
            <Fact
              label="Age"
              value={String(prescription.patient_age)}
              className="order-2 md:order-none"
            />
            <Fact label="Patient ID" value={patient.id} className="order-1 md:order-none" />
            <Fact
              label="Phone number"
              value={patient.phone ?? "Not given"}
              className="order-3 col-span-2 md:order-none md:col-span-1"
            />
            <Fact
              label="Email"
              value={patient.email ?? "Not given"}
              className="order-3 col-span-2 md:order-none md:col-span-1"
            />
          </dl>

          <section className={sectionStyle}>
            <h2 className="text-lg leading-6.5 font-semibold">Medicines</h2>
            <ol className="mt-4 grid gap-5 md:mt-5">
              {medicines.map((medicine) => (
                <li
                  key={medicine.position}
                  className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-0.5 text-base md:grid-cols-[1.25rem_1fr_7.5rem_12.5rem]"
                >
                  <span className="hidden text-muted md:inline">{medicine.position}.</span>
                  <span className="col-span-2 font-semibold wrap-anywhere md:col-span-1">
                    <span className="md:hidden">{medicine.position}. </span>
                    {medicine.name} {medicine.strength}
                  </span>
                  <span className="text-xl leading-7 font-semibold whitespace-nowrap">
                    {medicine.morning} + {medicine.noon} + {medicine.night}
                  </span>
                  <span>{describeTiming(medicine)}</span>
                </li>
              ))}
            </ol>
          </section>

          {advices.length > 0 && (
            <section className={sectionStyle}>
              <h2 className="text-lg leading-6.5 font-semibold">Advice</h2>
              <ol className="mt-2.5 grid gap-2 text-base">
                {advices.map((advice) => (
                  <li key={advice.position} className="wrap-anywhere">
                    {advice.position}. {advice.text}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {prescription.follow_up_date && (
            <section className={sectionStyle}>
              <h2 className="text-lg leading-6.5 font-semibold">Follow-up</h2>
              <p className="mt-2.5 text-base">
                Next visit: {formatDate(prescription.follow_up_date)}
              </p>
            </section>
          )}
        </div>

        <WriteAnotherLink className="mt-6 flex md:hidden" />
      </main>
    </>
  );
}

// "After meal, 5 days", or only "5 days" if the doctor did not choose.
function describeTiming(medicine: SavedPrescription["prescription_medicines"][number]) {
  const days = medicine.days === 1 ? "1 day" : `${medicine.days} days`;
  if (medicine.meal_timing === "before") return `Before meal, ${days}`;
  if (medicine.meal_timing === "after") return `After meal, ${days}`;
  return days;
}
