// Checks the key that the MedTrack backend sends to our API.
import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

// The header must look like "Authorization: Bearer <key>".
export function checkApiKey(header: string | null): "right" | "wrong" | "not-set" {
  const ourKey = process.env.PRESCRIPTION_API_KEY?.trim();
  if (!ourKey) return "not-set";

  const match = header?.match(/^Bearer +(\S+)$/i);
  if (!match) return "wrong";
  return isSameText(match[1], ourKey) ? "right" : "wrong";
}

// A hash always has the same length, and timingSafeEqual always takes the same time.
// So an attacker cannot guess the key letter by letter by measuring the time.
function isSameText(a: string, b: string) {
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(a), hash(b));
}
