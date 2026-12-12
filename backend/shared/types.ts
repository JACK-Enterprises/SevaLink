// Shared by the screens and the server.
export type Role = "customer" | "worker" | "admin";
export type Side = "customer" | "worker";
export type Unit = "hourly" | "daily" | "fixed";
export type WorkerStatus = "draft" | "pending" | "approved" | "rejected";
export type Stage =
  | "negotiating" | "locked" | "advance" | "arrived" | "workdone" | "finalpaid"
  | "completed" | "disputed" | "rejected" | "cancelled";

export const UNITS: Unit[] = ["hourly", "daily", "fixed"];
export const unitLabel: Record<Unit, string> = { hourly: "per hour", daily: "per day", fixed: "per job" };
export const PAY_METHODS = ["UPI", "Google Pay", "PhonePe", "Paytm", "Debit card", "Credit card", "Net banking"] as const;

export const stageLabel: Record<Stage, string> = {
  negotiating: "Waiting for a reply",
  locked: "Accepted, pay first half",
  advance: "Confirmed",
  arrived: "Work going on",
  workdone: "Pay second half",
  finalpaid: "Give the code",
  completed: "Done",
  disputed: "Problem reported",
  rejected: "Not accepted",
  cancelled: "Cancelled",
};
export const isOpen = (s: Stage) => !["completed", "rejected", "cancelled"].includes(s);

/** Phone numbers and pay-outside words, blocked in chat. */
export const LEAK = /(\d[\s-]?){10}|\b(gpay|phonepe|paytm|upi|cash)\b/i;

export type Category = {
  id: string; name: string; hint: string; icon: string; active: boolean;
  minHourly: number; maxHourly: number; minDaily: number; maxDaily: number; minFixed: number; maxFixed: number;
};
export type Rate = { categoryId: string; hourly: number | null; daily: number | null; fixed: number | null };
export type Announcement = { id: number; title: string; body: string; audience: string; active: boolean };

export type User = {
  id: string; role: Role; name: string; phone: string; email: string; photoId: string | null;
  address: string; city: string; pin: string; lat: number | null; lng: number | null; locationVerified: boolean;
};

export type WorkerCard = {
  id: string; name: string; photoId: string | null; city: string; about: string; skills: string;
  years: number; languages: string; online: boolean; availableNow: boolean; rating: number; reviews: number; jobs: number;
  km: number | null; pos: [number, number] | null; rates: Rate[]; favourite: boolean;
  badges: { id: boolean; address: boolean; skills: boolean; police: boolean };
};
export type Review = { id: number; by: string; stars: number; comment: string; when: string };
export type Photo = { id: string; caption: string };
export type WorkerDetail = WorkerCard & { days: number[]; start: string; end: string; reviewList: Review[]; portfolio: Photo[] };

export type MyWorker = {
  status: WorkerStatus; rejectReason: string; about: string; skills: string; years: number; languages: string;
  days: number[]; start: string; end: string; online: boolean; radiusKm: number;
  emergencyName: string; emergencyPhone: string; payoutKind: "upi" | "bank" | null; payoutHint: string;
  kycName: string; kycLast4: string; kycSent: boolean; kycDone: boolean;
  addressChecked: boolean; skillsChecked: boolean; policeChecked: boolean;
  rates: Rate[]; portfolio: Photo[]; missing: string[];
};

export type ChatItem = {
  id: number; from: Side; text: string; amount: number | null;
  status: "open" | "accepted" | "rejected" | "countered" | null; at: string;
};

export type BookingRow = {
  id: string; categoryName: string; other: string; state: Stage; kind: "instant" | "scheduled";
  emergency: boolean; when: string; price: number;
};

export type Booking = {
  id: string; state: Stage; categoryName: string; kind: "instant" | "scheduled"; emergency: boolean; when: string;
  details: string; address: string; pos: [number, number] | null; unit: Unit; units: number;
  listedPrice: number; price: number | null; minPrice: number; maxPrice: number;
  other: { id: string; name: string; photoId: string | null; rating: number; reviews: number };
  otp: string | null; otpTries: number; chat: ChatItem[]; photos: Photo[];
  /** Where the worker on the way is, if they are sharing it. Customer only. */
  mover: [number, number] | null;
  refund: { amount: number; status: string } | null; cancelFee: number; canReportNoShow: boolean;
  reviewed: boolean; problem: { reason: string; status: string; resolution: string } | null; note: string;
};

export type Notice = { id: number; body: string; link: string; seen: boolean; when: string };
