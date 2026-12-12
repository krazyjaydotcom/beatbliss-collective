import { stemUpgradeCents as calculateStemUpgradeCents } from "@/lib/all-access";
import { tierPriceCents } from "@/lib/licensing";

/** Browser-safe shared exports for the All Access STEM-upgrade display. */
export const stemUpgradeCents = calculateStemUpgradeCents;
export { tierPriceCents };
