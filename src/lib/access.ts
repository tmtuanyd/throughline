import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "throughline_access";
const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * Anyone may read a deployed demo. Starting runs and recording decisions costs money and changes
 * what others see, so those need the access code. On a developer's own machine they are open.
 */
export async function canEdit(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") return true;
  const code = process.env.ACCESS_CODE;
  const given = (await cookies()).get(COOKIE)?.value;
  if (!code || !given) return false;
  return timingSafeEqual(digest(digest(code).toString("hex")), digest(given));
}

export async function unlock(code: string): Promise<boolean> {
  const expected = process.env.ACCESS_CODE;
  if (!expected || !timingSafeEqual(digest(expected), digest(code))) return false;
  (await cookies()).set(COOKIE, digest(expected).toString("hex"), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 14, path: "/",
  });
  return true;
}
