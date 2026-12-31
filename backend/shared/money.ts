export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

/**
 * The customer pays the price, their commission and any material, in two halves (material with the
 * second). The worker receives the price, less their commission, plus the material.
 */
export function split(price: number, customerPct = 1, workerPct = 1, extras = 0) {
  const fee = Math.round((price * customerPct) / 100);
  const workerFee = Math.round((price * workerPct) / 100);
  const firstHalf = Math.round(price / 2);
  const firstFee = Math.round(fee / 2);
  return {
    price,
    fee,
    workerFee,
    extras,
    advance: firstHalf + firstFee,
    final: price - firstHalf + (fee - firstFee) + extras,
    clientTotal: price + fee + extras,
    payout: price - workerFee + extras,
  };
}
