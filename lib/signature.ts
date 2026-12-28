// Signs a text with our secret. The same text and secret always give the same signature.
// Without the secret, nobody can work out the signature for a changed text.
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { readSetting } from "./supabase";

export function sign(text: string) {
  return createHmac("sha256", readSetting("SESSION_SECRET")).update(text).digest("base64url");
}

export function isSignatureRight(text: string, signature: string) {
  const expected = Buffer.from(sign(text));
  const received = Buffer.from(signature);
  // timingSafeEqual needs equal lengths. It always takes the same time,
  // so an attacker cannot guess the signature letter by letter.
  return received.length === expected.length && timingSafeEqual(received, expected);
}
