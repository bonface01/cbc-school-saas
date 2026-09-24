import { GradeBand, Term } from "@prisma/client";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isValidEmail(value: unknown): value is string {
  return typeof value === "string" && EMAIL_PATTERN.test(value);
}

export function isValidGradeBand(value: unknown): value is GradeBand {
  return (
    typeof value === "string" &&
    (Object.values(GradeBand) as string[]).includes(value)
  );
}

export function isValidTerm(value: unknown): value is Term {
  return (
    typeof value === "string" && (Object.values(Term) as string[]).includes(value)
  );
}
