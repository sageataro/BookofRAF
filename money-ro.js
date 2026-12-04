const ron = new Intl.NumberFormat("ro-RO", { style: "currency", currency: "RON", currencyDisplay: "code" });

export const money = (bani) => ron.format(bani / 100);
