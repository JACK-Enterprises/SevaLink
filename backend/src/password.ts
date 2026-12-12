// Passwords are stored as a salted scrypt hash.
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(password, salt, 32).toString("hex")}`;
}

export function checkPassword(password: string, stored: string | null) {
  const [salt, hash] = (stored ?? "").split(":");
  // Hash even when there is no such account, so both cases take as long.
  const tried = scryptSync(password, Buffer.from(salt || "00", "hex"), 32);
  return Boolean(hash) && timingSafeEqual(tried, Buffer.from(hash, "hex"));
}
