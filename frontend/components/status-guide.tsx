import Link from "next/link";
import type { Side, Stage } from "@shared/types";
import { Listen } from "./listen";

// Plain words for every moment of a job: which step, and the one thing to do now.
const steps = ["Agree price", "Pay half", "Work", "Pay rest", "Code"];

type Line = [step: number, title: string, text: string];

const guide = (side: Side, name: string): Record<Stage, Line> =>
  side === "customer"
    ? {
        negotiating: [1, "Agree on a price", `Wait for ${name} to reply, or talk about the price below.`],
        locked: [2, "Pay the first half", `Tap Pay. Your money is kept safe. ${name} does not get it yet.`],
        advance: [3, "Booking confirmed", `${name} will come to you. Do not tell anyone your code yet.`],
        arrived: [3, "Work is going on", `Look at the work when ${name} finishes.`],
        workdone: [4, "Check the work, then pay the rest", "Work is good? Tap Pay. Not good? Tap Report a problem."],
        finalpaid: [5, `Tell ${name} your code`, `Say the 6 numbers. This gives ${name} the money.`],
        completed: [6, "All done", `Give ${name} stars, so other people know how the work was.`],
        disputed: [4, "We are checking your problem", "Your money is safe while support looks at it."],
        rejected: [1, "Not accepted", `${name} cannot take this job. Choose another worker.`],
        cancelled: [1, "Cancelled", "This booking is closed."],
      }
    : {
        negotiating: [1, "Reply to this request", "Accept the price, send your own price, or say you cannot take it."],
        locked: [2, "Wait for the first payment", `Do not leave yet. This screen changes when ${name} pays.`],
        advance: [3, `Go to ${name}`, "Tap Directions. When you reach, tap I have arrived."],
        arrived: [3, "Do the work", "When you finish, tap Work complete."],
        workdone: [4, "Wait for the rest of the money", `Ask ${name} to check the work and pay.`],
        finalpaid: [5, "Ask for the code", `Type the 6 numbers ${name} tells you. Then you get your money.`],
        completed: [6, "Job finished", "Your money is on the way."],
        disputed: [4, "A problem was reported", "Support will check what happened. Please wait."],
        rejected: [1, "You turned this down", "Nothing to do."],
        cancelled: [1, "Cancelled", "This booking is closed."],
      };

export function StatusGuide({ side, stage, name }: { side: Side; stage: Stage; name: string }) {
  const [step, title, text] = guide(side, name.split(" ")[0])[stage];
  const closed = stage === "rejected" || stage === "cancelled";
  const label = closed ? "Closed" : step > steps.length ? "Finished" : `Step ${step} of ${steps.length}`;
  return (
    <section aria-label="What to do now" aria-live="polite" className="rounded-card border-2 border-ink bg-lavender p-5">
      {!closed && (
        <ol aria-hidden className="mb-2 grid grid-cols-5 gap-1.5">
          {steps.map((s, i) => (
            <li key={s}>
              <span className={`block h-2.5 rounded-full border-[1.5px] border-ink ${i + 1 < step ? "bg-ink" : i + 1 === step ? "bg-brand" : "bg-white"}`} />
              <span className={`mt-1 block text-center text-[0.7rem] leading-tight ${i + 1 === step ? "font-extrabold" : "font-medium"}`}>{s}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="text-sm font-bold">{label}</p>
      <h2 className="text-2xl leading-tight font-extrabold">{title}</h2>
      <p className="mt-1">{text}</p>
      <div className="mt-2 flex items-center gap-3">
        <Listen text={`${label}. ${title}. ${text}`} />
        <Link href={`/help?for=${side}`} className="py-2 text-sm font-bold underline underline-offset-4">How does this work?</Link>
      </div>
    </section>
  );
}
