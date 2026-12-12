// Errors and input checks shared by every part of the API.
import type { Sql, Tx } from "./db.ts";

export class RuleError extends Error {
  status: number;
  constructor(message: string, status = 409) {
    super(message);
    this.status = status;
  }
}

export function must(ok: unknown, why: string, status = 409): asserts ok {
  if (!ok) throw new RuleError(why, status);
}

export type Body = Record<string, unknown>;

export const text = (v: unknown, max: number, what: string, required = true): string => {
  const s = typeof v === "string" ? v.trim() : "";
  must(!required || s, `Enter ${what}.`);
  must(s.length <= max, `Make ${what} shorter (up to ${max} letters).`);
  return s;
};

export const int = (v: unknown, min: number, max: number, what: string): number => {
  const n = typeof v === "number" ? v : Number(v);
  must(v !== "" && v != null && Number.isInteger(n) && n >= min && n <= max, `${what} must be from ${min} to ${max}.`);
  return n;
};

export const phone = (v: unknown) => {
  const s = typeof v === "string" ? v.trim() : "";
  must(/^[6-9]\d{9}$/.test(s), "Enter a 10-digit mobile number that starts with 6, 7, 8 or 9.");
  return s;
};

export const coords = (lat: unknown, lng: unknown): [number, number] | null => {
  if (lat == null || lng == null || lat === "" || lng === "") return null;
  const a = Number(lat);
  const b = Number(lng);
  must(Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180, "That location is not valid.");
  return [a, b];
};

export const notify = (sql: Sql | Tx, userId: string, body: string, link = "") =>
  sql`insert into ls_notifications (user_id, body, link) values (${userId}, ${body}, ${link})`;

export const log = (sql: Sql | Tx, userId: string | null, kind: string, detail = "", suspicious = false) =>
  sql`insert into ls_activity (user_id, kind, detail, suspicious) values (${userId}, ${kind}, ${detail}, ${suspicious})`;
