import { z } from "zod";

export const revealContactSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(160, "Use 160 characters or fewer."),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(254)
    .transform((value) => value.toLowerCase()),
  phone: z
    .string()
    .trim()
    .max(30, "Enter a valid phone number.")
    .regex(/^\+?[\d\s().-]+$/, "Enter a valid phone number.")
    .refine((value) => {
      const digits = value.replace(/\D/g, "");
      return digits.length >= 7 && digits.length <= 15;
    }, "Use a phone number with 7–15 digits."),
});
export type RevealContact = z.infer<typeof revealContactSchema>;
export type RevealSequence = { count: number; lastAt: number };
export function advanceReveal(previous: RevealSequence, now: number) {
  const count = now - previous.lastAt >= 10_000 ? 1 : previous.count + 1;
  return { sequence: { count: count === 7 ? 0 : count, lastAt: now }, reveal: count === 7 };
}
export function maySubmitReveal(enabled: boolean, pending: boolean) {
  return enabled && !pending;
}
