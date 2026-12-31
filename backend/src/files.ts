// Photos: profile, past work, and pictures of the problem. Kept in the database for now.
import type { Sql } from "./db.ts";
import { must, text, type Body } from "./rules.ts";
import type { User } from "../shared/types.ts";

const MAX = 700_000; // bytes, after the screen has shrunk the picture
const MAX_CERTIFICATE = 5 * 1024 * 1024;

/** A certificate is a PDF or a JPG (or PNG) of up to 5 MB, sent as it is. */
function readCertificate(data: unknown) {
  must(typeof data === "string", "Choose a file.");
  const bytes = Buffer.from(data, "base64");
  must(bytes.length > 100 && bytes.length <= MAX_CERTIFICATE, "Use a file of up to 5 MB.");
  const mime = bytes.subarray(0, 5).toString() === "%PDF-" ? "application/pdf"
    : bytes[0] === 0xff && bytes[1] === 0xd8 ? "image/jpeg" : bytes.subarray(1, 4).toString() === "PNG" ? "image/png" : "";
  must(mime, "Use a PDF or JPG file.");
  return { bytes, mime };
}

function readImage(data: unknown) {
  must(typeof data === "string", "Choose a photo.");
  const bytes = Buffer.from(data, "base64");
  must(bytes.length > 100 && bytes.length <= MAX, "That photo is too large.");
  // Trust the file's first bytes, not what the browser says it is.
  const mime = bytes[0] === 0xff && bytes[1] === 0xd8 ? "image/jpeg" : bytes.subarray(1, 4).toString() === "PNG" ? "image/png" : "";
  must(mime, "Use a JPG or PNG photo.");
  return { bytes, mime };
}

export async function upload(sql: Sql, me: User, body: Body) {
  const kinds = ["portfolio", "booking", "idcard", "certificate", "before", "after"];
  const kind = kinds.includes(body.kind as string) ? (body.kind as string) : "photo";
  const { bytes, mime } = kind === "certificate" ? readCertificate(body.data) : readImage(body.data);
  const caption = text(body.caption, 80, "a caption", false);
  const work = kind === "before" || kind === "after";
  const bookingId = kind === "booking" || work ? text(body.bookingId, 20, "the booking") : null;

  if (kind === "portfolio") {
    must(me.role === "worker", "Only workers add work photos.", 403);
    const [c] = await sql`select count(*)::int as n from ls_files where owner_id = ${me.id} and kind = 'portfolio'`;
    must(c.n < 12, "You can keep 12 work photos. Remove one first.");
  }
  if (kind === "certificate") {
    must(me.role === "worker", "Only workers add certificates.", 403);
    const [c] = await sql`select count(*)::int as n from ls_files where owner_id = ${me.id} and kind = 'certificate'`;
    must(c.n < 3, "You can keep 3 certificates. Remove one first.");
  }
  if (kind === "idcard") {
    must(me.role === "worker", "Only workers send an ID.", 403);
    const [w] = await sql`select 1 from ls_workers where user_id = ${me.id} and kyc_ref is null`;
    must(w, "Your ID is already checked.");
  }
  if (kind === "booking") {
    const [b] = await sql`select 1 from ls_bookings where id = ${bookingId} and customer_id = ${me.id}`;
    must(b, "That booking was not found.", 404);
    const [c] = await sql`select count(*)::int as n from ls_files where booking_id = ${bookingId} and kind = 'booking'`;
    must(c.n < 4, "Up to 4 photos for one booking.");
  }
  if (work) {
    const [b] = await sql`select state from ls_bookings where id = ${bookingId} and worker_id = ${me.id}`;
    must(b, "That booking was not found.", 404);
    must(b.state === "arrived" || (kind === "after" && b.state === "workdone"), "Work photos are added while you are at the job.");
    const [c] = await sql`select count(*)::int as n from ls_files where booking_id = ${bookingId} and kind = ${kind}`;
    must(c.n < 4, "Up to 4 before photos and 4 after photos.");
  }
  const [file] = await sql`
    insert into ls_files (owner_id, kind, booking_id, caption, mime, data)
    values (${me.id}, ${kind}, ${bookingId}, ${caption}, ${mime}, ${bytes}) returning id`;
  if (kind === "photo") {
    await sql`update ls_users set photo_id = ${file.id} where id = ${me.id}`;
    await sql`delete from ls_files where owner_id = ${me.id} and kind = 'photo' and id <> ${file.id}`;
  }
  if (kind === "idcard") await sql`delete from ls_files where owner_id = ${me.id} and kind = 'idcard' and id <> ${file.id}`;
  return { id: file.id as string };
}

/** Work photos can be taken back only while the job is still going on. */
export const removeFile = (sql: Sql, me: User, id: string) =>
  sql`delete from ls_files f where f.id::text = ${id} and f.owner_id = ${me.id} and (
    f.kind in ('portfolio','certificate')
    or (f.kind in ('before','after') and exists (select 1 from ls_bookings b where b.id = f.booking_id
        and (b.state = 'arrived' or (f.kind = 'after' and b.state = 'workdone')))))`;

/**
 * Profile and work photos are public. Booking photos are only for the two people and the admin.
 * ID photos and certificates are only for their owner and the admin.
 */
export async function readFile(sql: Sql, me: User | null, id: string) {
  const [f] = await sql`
    select f.kind, f.mime, f.data, f.owner_id, b.customer_id, b.worker_id from ls_files f
    left join ls_bookings b on b.id = f.booking_id where f.id::text = ${id}`;
  const open = f?.kind === "photo" || f?.kind === "portfolio";
  const mine = me && f && (me.role === "admin" || (f.kind === "idcard" || f.kind === "certificate" ? me.id === f.owner_id : me.id === f.customer_id || me.id === f.worker_id));
  must(f && (open || mine), "Photo not found.", 404);
  return { mime: f.mime as string, data: f.data as Buffer, private: !open };
}
