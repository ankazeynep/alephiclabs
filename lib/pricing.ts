export const pricing = {
  selfPaced: {
    name: "Self-paced video training",
    amount: 750,
    price: "$750",
    note: "One-time purchase",
  },
  privateLive: {
    name: "Private live training",
    amount: 2500,
    price: "$2,500",
    note: "One-time purchase",
  },
  consulting: {
    name: "GEO & AEO strategy consulting",
    amount: 150,
    price: "$150/hour",
  },
  small: {
    name: "Small businesses",
    amount: 1250,
    price: "$1,250/month",
  },
  mid: {
    name: "Mid-sized businesses",
    amount: 2500,
    price: "From $2,500/month",
  },
} as const;

/** Illustrative in-house employment scenario (annual, USD). */
export const inHouseCosts = [
  { label: "Base salary", amount: 90000 },
  { label: "Employer Social Security contribution", amount: 5580 },
  { label: "Employer Medicare contribution", amount: 1305 },
  { label: "Federal unemployment tax", amount: 42 },
  { label: "State unemployment and workers' compensation", amount: 500 },
  { label: "Employer retirement contribution", amount: 3600 },
  { label: "Health insurance", amount: 8132 },
  { label: "GEO software and hardware", amount: 4000 },
] as const;

export const inHouseTotal = inHouseCosts.reduce((sum, c) => sum + c.amount, 0);
/** Upper end of the end-to-end scope, used only for the in-house comparison. */
export const agencyMonthlyMax = 7500;
export const agencyAnnualMin = pricing.mid.amount * 12;
export const agencyAnnualMax = agencyMonthlyMax * 12;
/** Largest saving in the comparison: in-house cost minus the lowest agency fee. */
export const maxAnnualSavings = inHouseTotal - agencyAnnualMin;

export const usd = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
