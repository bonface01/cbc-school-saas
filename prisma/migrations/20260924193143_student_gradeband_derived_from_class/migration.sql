-- AlterTable
-- Student.gradeBand is removed: it could drift out of sync with the
-- gradeBand of the class a student is actually enrolled in. The
-- authoritative value is always Class.gradeBand, read via the
-- Student -> Class relation instead of a duplicated column.
ALTER TABLE "Student" DROP COLUMN "gradeBand";
