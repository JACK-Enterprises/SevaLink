"use client";

import { useState } from "react";
import { NeedLogin } from "@/components/need-login";
import { Page } from "@/components/shell";
import { Button, Card, ErrorNote, Field, Loading, cx, inputClass } from "@/components/ui";
import { api, useAction, useLoad } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { inr } from "@shared/money";
import { PAY_METHODS, WALLET_TOPUP_MAX, WALLET_TOPUP_MIN, type Wallet } from "@shared/types";

export default function WalletPage() {
  return (
    <NeedLogin role="customer">
      <Screen />
    </NeedLogin>
  );
}

const chip = (on: boolean) => cx("min-h-11 rounded-full border-2 border-ink px-4 text-sm font-bold", on ? "bg-navy text-white" : "bg-white hover:bg-brand-tint");

function Screen() {
  const t = useT();
  const { data, error, setData } = useLoad<Wallet>("wallet", 15000);
  const action = useAction();
  const [amount, setAmount] = useState("500");
  const [method, setMethod] = useState<string>(PAY_METHODS[0]);
  const [added, setAdded] = useState(0);
  const value = Number(amount);
  const valid = value >= WALLET_TOPUP_MIN && value <= WALLET_TOPUP_MAX;

  return (
    <Page title={t("Wallet")} back="/customer/account">
      {error && <ErrorNote>{error}</ErrorNote>}
      {!data ? !error && <Loading /> : (
        <>
          <Card className="bg-brand">
            <p className="text-sm font-bold">{t("Wallet balance")}</p>
            <p className="tabular text-5xl font-extrabold tracking-[-0.043em]">{inr(data.balance)}</p>
            <p className="text-sm">{t("Use it to pay for bookings. Refunds for wallet payments come back here.")}</p>
          </Card>

          <Card>
            <form className="space-y-3" onSubmit={async (e) => {
              e.preventDefault();
              setAdded(0);
              if (valid && (await action.run(async () => setData(await api<Wallet>("wallet", { amount: value, method }))))) setAdded(value);
            }}>
              <h2 className="text-lg font-bold">{t("Add money")}</h2>
              <div className="flex flex-wrap gap-2">
                {[200, 500, 1000, 2000].map((n) => (
                  <button key={n} type="button" aria-pressed={value === n} onClick={() => { setAmount(String(n)); setAdded(0); }} className={chip(value === n)}>{inr(n)}</button>
                ))}
              </div>
              <Field label={t("Amount in ₹")} hint={t("From {a} to {b}.", { a: inr(WALLET_TOPUP_MIN), b: inr(WALLET_TOPUP_MAX) })}>
                <input inputMode="numeric" maxLength={5} value={amount} onChange={(e) => { setAmount(e.target.value.replace(/\D/g, "")); setAdded(0); }} className={cx(inputClass, "tabular text-lg font-bold")} />
              </Field>
              <fieldset className="flex flex-wrap gap-2">
                <legend className="mb-1.5 text-sm font-bold">{t("Payment method")}</legend>
                {PAY_METHODS.map((m) => (
                  <label key={m} className={cx(chip(method === m), "grid cursor-pointer place-items-center has-focus-visible:ring-2 has-focus-visible:ring-ink")}>
                    <input type="radio" name="method" className="sr-only" checked={method === m} onChange={() => setMethod(m)} />
                    {t(m)}
                  </label>
                ))}
              </fieldset>
              {action.error && <ErrorNote>{action.error}</ErrorNote>}
              {added > 0 && <p role="status" className="font-bold text-good">{t("{amount} added to your wallet.", { amount: inr(added) })}</p>}
              <Button type="submit" size="lg" block disabled={!valid || action.busy}>
                {action.busy ? t("Confirming payment…") : t("Add {amount}", { amount: valid ? inr(value) : "" })}
              </Button>
              <p className="text-center text-sm text-ink-2">{t("Test payment: no money moves.")}</p>
            </form>
          </Card>

          <section aria-labelledby="history">
            <h2 id="history" className="mb-2 text-xl font-bold">{t("Wallet history")}</h2>
            {data.entries.length ? (
              <ul className="divide-y divide-line rounded-card border-2 border-ink bg-white px-5">
                {data.entries.map((e) => (
                  <li key={e.id} className="flex justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="font-bold">{t(e.note)}</p>
                      <p className="text-sm text-ink-2">{[e.booking, e.when].filter(Boolean).join(" · ")}</p>
                    </div>
                    <p className={cx("tabular shrink-0 font-bold", e.amount > 0 && "text-good")}>{e.amount > 0 ? "+" : "−"}{inr(Math.abs(e.amount))}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <Card><p className="font-bold">{t("Nothing yet.")}</p><p className="text-ink-2">{t("Money you add and spend appears here.")}</p></Card>
            )}
          </section>
        </>
      )}
    </Page>
  );
}
