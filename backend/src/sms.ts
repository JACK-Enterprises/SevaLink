// Sending codes by text message. With no SMS company set up, the app is in test mode.
import { RuleError } from "./rules.ts";

/** APP_MODE=live is for real people: codes are only ever sent by SMS. */
export const live = () => process.env.APP_MODE === "live";

export const smsProvider = () => (process.env.SMS_PROVIDER === "msg91" || process.env.SMS_PROVIDER === "twilio" ? process.env.SMS_PROVIDER : "");

const needs = { msg91: ["MSG91_AUTH_KEY", "MSG91_TEMPLATE_ID"], twilio: ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_FROM"] };

/** What is wrong with the settings, or "" when the server may start. */
export function settingsProblem() {
  const provider = smsProvider();
  if (process.env.SMS_PROVIDER && !provider) return "SMS_PROVIDER must be msg91 or twilio.";
  const missing = provider ? needs[provider].filter((name) => !process.env[name]) : [];
  if (missing.length) return `Also set ${missing.join(", ")}.`;
  if (live() && !provider) return "APP_MODE=live needs an SMS company: set SMS_PROVIDER.";
  if (live() && !process.env.APP_SECRET) return "APP_MODE=live needs APP_SECRET, a long random value.";
  return "";
}

export async function sendCode(mobile: string, code: string) {
  const env = process.env;
  const res = await (smsProvider() === "msg91"
    ? // The template in MSG91 must contain ##otp##.
      fetch("https://control.msg91.com/api/v5/flow", {
        method: "POST",
        headers: { authkey: env.MSG91_AUTH_KEY!, "content-type": "application/json" },
        body: JSON.stringify({ template_id: env.MSG91_TEMPLATE_ID, recipients: [{ mobiles: `91${mobile}`, otp: code }] }),
        signal: AbortSignal.timeout(10_000),
      })
    : fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`, {
        method: "POST",
        headers: { authorization: `Basic ${Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString("base64")}` },
        body: new URLSearchParams({ To: `+91${mobile}`, From: env.TWILIO_FROM!, Body: `${code} is your LabourSathi code. It works for 5 minutes. Do not share it.` }),
        signal: AbortSignal.timeout(10_000),
      })
  ).catch(() => null);
  const data = (await res?.json().catch(() => null)) as { type?: string } | null;
  // MSG91 answers 200 even when it refuses, so its own "type" is checked too.
  if (!res?.ok || data?.type === "error") {
    console.error("SMS was not sent:", res?.status ?? "no answer", JSON.stringify(data)?.slice(0, 200));
    throw new RuleError("We could not send the SMS. Please try again in a minute.", 502);
  }
}
