import { GradeBand } from "@prisma/client";

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isValidGradeBand(value: unknown): value is GradeBand {
  return (
    typeof value === "string" &&
    (Object.values(GradeBand) as string[]).includes(value)
  );
}
