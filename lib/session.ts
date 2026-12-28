// The login cookie. It looks like this: doc-001.1798500000000.SIGNATURE
// (who is logged in, when the login ends, and a signature only our server can make).
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getSupabase, readSetting } from "./supabase";

const COOKIE_NAME = "session";
const TWELVE_HOURS_IN_SECONDS = 12 * 60 * 60;

export type Doctor = {
  id: string;
  name: string;
  speciality: string;
  degrees: string;
  workplace: string;
};

// The same text and secret always give the same signature.
// Without the secret, nobody can work out the signature for a changed text.
function sign(text: string) {
  return createHmac("sha256", readSetting("SESSION_SECRET")).update(text).digest("base64url");
}

export async function createSession(doctorId: string) {
  const endsAt = Date.now() + TWELVE_HOURS_IN_SECONDS * 1000;
  const content = `${doctorId}.${endsAt}`;

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, `${content}.${sign(content)}`, {
    httpOnly: true, // scripts in the browser cannot read it
    secure: process.env.NODE_ENV === "production", // the real site sends it over HTTPS only
    sameSite: "lax", // other websites cannot send forms with it
    maxAge: TWELVE_HOURS_IN_SECONDS,
    path: "/",
  });
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

// Returns the doctor's id, or null if the cookie was changed or has expired.
function readDoctorId(cookieValue: string) {
  const [doctorId, endsAt, signature, ...extra] = cookieValue.split(".");
  if (!doctorId || !endsAt || !signature || extra.length > 0) return null;

  const expected = Buffer.from(sign(`${doctorId}.${endsAt}`));
  const received = Buffer.from(signature);
  // timingSafeEqual needs equal lengths. It always takes the same time,
  // so an attacker cannot guess the signature letter by letter.
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;

  // Checked here too, because a person can change the cookie's end date in the browser.
  const isStillValid = Date.now() < Number(endsAt);
  return isStillValid ? doctorId : null;
}

// Every protected page and action must call this first.
// Returns null when nobody is logged in.
export async function getLoggedInDoctor(): Promise<Doctor | null> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(COOKIE_NAME);
  if (!cookie) return null;

  const doctorId = readDoctorId(cookie.value);
  if (!doctorId) return null;

  const { data, error } = await getSupabase()
    .from("doctors")
    .select("id, name, speciality, degrees, workplace")
    .eq("id", doctorId)
    .abortSignal(AbortSignal.timeout(10_000))
    .maybeSingle();

  // Shows app/error.tsx.
  if (error) throw new Error(`Could not load the doctor: ${error.message}`);
  return data;
}
