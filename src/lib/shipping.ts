// Rough weight per category (kg) used for shipping estimates.
const WEIGHT: Record<string, number> = {
  Leker: 0.8, Kort: 0.2, Brettspill: 1.2, Puslespill: 0.8, Bøker: 0.5, Dukker: 0.6,
  Biler: 0.5, Videospill: 0.3, Sport: 1.0, Musikk: 1.5, Elektronikk: 1.0, Klær: 0.4,
};
export const estimateWeightKg = (category?: string) => WEIGHT[category || ""] ?? 1;

// Tiered parcel prices (NOK), similar to typical Norwegian parcel rates.
const TIERS: [number, number][] = [[1, 79], [5, 129], [10, 199], [25, 299], [35, 399]];
export const estimateShipping = (totalKg: number) => {
  for (const [max, price] of TIERS) if (totalKg <= max) return price;
  return 499;
};
