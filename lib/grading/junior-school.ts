/**
 * Standard CBC Junior School competency bands. Ordered highest-first;
 * each score maps to the first band whose range it falls in.
 */
export const JUNIOR_SCHOOL_COMPETENCY_BANDS = [
  { level: "EE", label: "Exceeding Expectation", min: 80, max: 100 },
  { level: "ME", label: "Meeting Expectation", min: 50, max: 79 },
  { level: "AE", label: "Approaching Expectation", min: 30, max: 49 },
  { level: "BE", label: "Below Expectation", min: 0, max: 29 },
] as const;

export type JuniorSchoolCompetencyLevel =
  (typeof JUNIOR_SCHOOL_COMPETENCY_BANDS)[number]["level"];

export function computeJuniorSchoolCompetencyLevel(
  score: number
): JuniorSchoolCompetencyLevel {
  const band = JUNIOR_SCHOOL_COMPETENCY_BANDS.find(
    (b) => score >= b.min && score <= b.max
  );

  if (!band) {
    throw new Error(`Score ${score} is outside the 0-100 grading range`);
  }

  return band.level;
}
