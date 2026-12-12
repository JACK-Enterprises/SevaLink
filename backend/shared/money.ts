export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

/** 1% from the customer on top, 1% from the worker's payout, paid in two halves. */
export function split(price: number) {
  const fee = Math.round(price * 0.01);
  const firstHalf = Math.round(price / 2);
  const firstFee = Math.round(fee / 2);
  return {
    price,
    fee,
    advance: firstHalf + firstFee,
    final: price - firstHalf + (fee - firstFee),
    clientTotal: price + fee,
    payout: price - fee,
  };
}
