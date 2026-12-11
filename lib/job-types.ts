// Shared by the screens and the server.
export type Stage = "negotiating" | "locked" | "advance" | "arrived" | "workdone" | "finalpaid" | "completed" | "disputed";
export type Side = "client" | "worker";

export type ChatItem =
  | { kind: "text"; from: Side; text: string; at: string }
  | { kind: "offer"; from: Side; amount: number; status: "open" | "accepted" | "rejected" | "countered"; at: string };

export type JobSnapshot = {
  stage: Stage;
  price: number | null;
  chat: ChatItem[];
  online: boolean;
  otpTries: number;
  /** The completion code. Only the client's screens receive it. */
  otp: string | null;
};

/** Phone numbers and pay-outside words, blocked in chat. */
export const LEAK = /(\d[\s-]?){10}|\b(gpay|phonepe|paytm|upi|cash)\b/i;
