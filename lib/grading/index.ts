import { GradeBand } from "@prisma/client";
import { computeJuniorSchoolCompetencyLevel } from "./junior-school";

/**
 * Single dispatch point for turning a numeric score into a competency
 * level. Each GradeBand gets its own grading module (thresholds differ
 * completely between bands, e.g. Senior School will use a different
 * scale entirely) — add a case here as each is implemented.
 */
export function computeCompetencyLevel(
  gradeBand: GradeBand,
  score: number
): string {
  switch (gradeBand) {
    case "JUNIOR_SCHOOL":
      return computeJuniorSchoolCompetencyLevel(score);
    default:
      throw new Error(`No grading logic implemented yet for ${gradeBand}`);
  }
}

export const GRADED_GRADE_BANDS: GradeBand[] = ["JUNIOR_SCHOOL"];
