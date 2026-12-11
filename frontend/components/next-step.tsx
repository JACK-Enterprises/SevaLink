import Link from "next/link";
import type { Side, Stage } from "@shared/job-types";
import { Listen } from "./listen";
import { cx } from "./ui";

// Plain words for every moment of a job: which step, and the one thing to do now.
const steps = ["Agree price", "Pay half", "Work", "Pay rest", "Code"];

const guide: Record<Side, Record<Stage, [step: number, title: string, text: string]>> = {
  client: {
    negotiating: [1, "Agree on a price", "Happy with Ramesh's price? Tap Accept. Want less? Tap the Offer button and type your price."],
    locked: [2, "Pay the first half", "Tap the Pay button. Your money is kept safe. Ramesh does not get it yet."],
    advance: [3, "Ramesh is coming", "Nothing to do now. Do not tell anyone your code yet."],
    arrived: [3, "Work is going on", "Nothing to do now. Look at the work when Ramesh finishes."],
    workdone: [4, "Check the work, then pay the rest", "Work is good? Tap Pay. Not good? Tap Something is wrong, below."],
    finalpaid: [5, "Tell Ramesh your code", "Say the 6 numbers to Ramesh. This gives Ramesh the money."],
    completed: [6, "All done", "Give Ramesh stars, so other people know the work was good."],
    disputed: [4, "We are checking your problem", "Your money is safe. Our support team will contact you."],
  },
  worker: {
    negotiating: [1, "Agree on a price", "Reply to Priya's price. Or tap the Offer button and type your price."],
    locked: [2, "Wait for the first payment", "Do not leave yet. This screen changes when Priya pays."],
    advance: [3, "Go to Priya's home", "Tap Directions. When you reach, tap I have arrived."],
    arrived: [3, "Do the work", "When you finish, tap Work complete."],
    workdone: [4, "Wait for the rest of the money", "Ask Priya to check the work and pay."],
    finalpaid: [5, "Ask Priya for the code", "Type the 6 numbers Priya tells you. Then you get your money."],
    completed: [6, "You are paid", "Your money is on the way to your bank."],
    disputed: [4, "Priya reported a problem", "Support will check what happened. Please wait."],
  },
};

export function NextStep({ side, stage, compact }: { side: Side; stage: Stage; compact?: boolean }) {
  const [step, title, text] = guide[side][stage];
  const label = step > steps.length ? "Finished" : `Step ${step} of ${steps.length}`;
  return (
    <section aria-label="What to do now" aria-live="polite" className={cx("bg-lavender", compact ? "border-b-2 border-ink px-4 py-3" : "rounded-card border-2 border-ink p-5")}>
      <ol aria-hidden className="mb-2 grid grid-cols-5 gap-1.5">
        {steps.map((s, i) => (
          <li key={s}>
            <span className={cx("block h-2.5 rounded-full border-[1.5px] border-ink", i + 1 < step ? "bg-ink" : i + 1 === step ? "bg-brand" : "bg-white")} />
            {!compact && <span className={cx("mt-1 block text-center text-[0.7rem] leading-tight", i + 1 === step ? "font-extrabold" : "font-medium")}>{s}</span>}
          </li>
        ))}
      </ol>
      <p className="text-sm font-bold">{label}</p>
      <h2 className={cx("font-extrabold", compact ? "text-lg leading-snug" : "text-2xl leading-tight")}>{title}</h2>
      <p className="mt-1">{text}</p>
      <div className="mt-2 flex items-center gap-3">
        <Listen text={`${label}. ${title}. ${text}`} />
        <Link href={`/help?for=${side}`} className="py-2 text-sm font-bold underline underline-offset-4">How does this work?</Link>
      </div>
    </section>
  );
}
