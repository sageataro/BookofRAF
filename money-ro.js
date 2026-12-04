const ron = new Intl.NumberFormat("ro-RO", { style: "currency", currency: "RON", currencyDisplay: "code" });

export const money = (bani) => {
  const n = Number(bani);
  return ron.format((Number.isFinite(n) ? n : 0) / 100);
};
