import { formatDate } from "@/lib/dates";

type Props = {
  doctor: { name: string; degrees: string; speciality: string; workplace: string };
  prescriptionId: string;
  issueDate: string;
};

// The top of the form and of the saved prescription.
export function PrescriptionHeader({ doctor, prescriptionId, issueDate }: Props) {
  return (
    <div className="md:flex md:justify-between md:gap-8">
      <div>
        <h2 className="text-lg leading-6.5 font-semibold">{doctor.name}</h2>
        <p className="mt-0.5 text-base">{doctor.degrees}</p>
        <p className="mt-0.5 text-sm text-muted">
          {doctor.speciality} · {doctor.workplace}
        </p>
      </div>
      <dl className="mt-7 grid shrink-0 grid-cols-2 gap-4 md:mt-0 md:flex md:gap-10">
        <Fact label="Prescription ID" value={prescriptionId} />
        <Fact label="Issuing date" value={formatDate(issueDate)} />
      </dl>
    </div>
  );
}

// A small grey label with a bold value under it.
export function Fact({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 text-base font-semibold wrap-anywhere">{value}</dd>
    </div>
  );
}
