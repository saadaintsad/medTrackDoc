"use server";
// Server Actions: the forms in the browser start them, but they run only on the server.

import { redirect, RedirectType } from "next/navigation";
import { createSession, deleteSession } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";

export type LoginState = {
  error: "wrong-login" | "no-database" | null;
  username: string;
};

export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  let doctorId: string | undefined;
  try {
    // The database compares the password with the stored hash.
    // It returns one doctor, or an empty list if either value is wrong.
    const { data, error } = await getSupabase()
      .rpc("check_doctor_login", { p_username: username, p_password: password })
      .abortSignal(AbortSignal.timeout(10_000));
    if (error) throw new Error(error.message);
    doctorId = data[0]?.id;
  } catch (error) {
    // Seen only in the server's log. Never log the password.
    console.error("Login check failed:", error);
    return { error: "no-database", username };
  }

  if (!doctorId) return { error: "wrong-login", username };

  await createSession(doctorId);
  // redirect() works by throwing, so it must stay outside try/catch.
  // "replace" means the Back button does not return to the log in page.
  redirect("/prescriptions/new", RedirectType.replace);
}

export async function logout() {
  // Deleting a cookie here also clears the pages Next.js keeps in the browser,
  // so the Back button has to ask the server again.
  await deleteSession();
  redirect("/", RedirectType.replace);
}
