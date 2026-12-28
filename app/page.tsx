import { redirect } from "next/navigation";
import { getLoggedInDoctor } from "@/lib/session";
import { LoginForm } from "./login-form";

// Log in page. Phone: no card, starts at the top. PC (md and wider): a card in the centre.
export default async function LoginPage() {
  const doctor = await getLoggedInDoctor();
  if (doctor) redirect("/prescriptions/new");

  return (
    <main className="flex min-h-dvh flex-col px-4 pt-18 pb-8 md:items-center md:justify-center md:py-8">
      <h1 className="text-[28px] leading-9 font-semibold">MedTrack</h1>
      <p className="mt-1 text-base text-muted">Doctor website · NHN simulator</p>

      <section className="mt-5 md:mt-6 md:w-110 md:rounded-lg md:border md:border-line md:bg-surface md:p-10">
        <h2 className="text-lg leading-6.5 font-semibold">Doctor log in</h2>
        <LoginForm />
      </section>
    </main>
  );
}
