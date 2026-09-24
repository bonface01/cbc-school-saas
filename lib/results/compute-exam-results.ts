import { prisma } from "@/lib/prisma";

export interface StudentExamResultSubject {
  subjectId: string;
  subjectName: string;
  score: number;
  competencyLevel: string | null;
}

export interface StudentExamResult {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  scores: StudentExamResultSubject[];
  mean: number | null;
  rank: number | null;
}

export interface ExamResults {
  results: StudentExamResult[];
  // How many students actually have at least one score — the
  // denominator for "rank X out of totalRanked".
  totalRanked: number;
}

/**
 * Every active student in the exam's class, with their scores for this
 * exam, mean, and class rank. Students with no scores yet get
 * mean/rank: null and sort after everyone who has been scored.
 * Rank uses standard competition ranking: tied means share a rank, and
 * the next rank skips accordingly (e.g. 1, 1, 3).
 */
export async function computeExamResults(
  schoolId: string,
  examId: string,
  classId: string
): Promise<ExamResults> {
  const [students, scores] = await Promise.all([
    prisma.student.findMany({
      where: { schoolId, classId, isActive: true },
      orderBy: { name: "asc" },
    }),
    prisma.score.findMany({
      where: { schoolId, examId },
      include: { subject: true },
    }),
  ]);

  const scoresByStudent = new Map<string, typeof scores>();
  for (const score of scores) {
    const list = scoresByStudent.get(score.studentId) ?? [];
    list.push(score);
    scoresByStudent.set(score.studentId, list);
  }

  const withMeans = students.map((student) => {
    const studentScores = scoresByStudent.get(student.id) ?? [];
    const mean =
      studentScores.length > 0
        ? studentScores.reduce((sum, s) => sum + s.score, 0) / studentScores.length
        : null;

    return {
      studentId: student.id,
      studentName: student.name,
      admissionNumber: student.admissionNumber,
      scores: studentScores.map((s) => ({
        subjectId: s.subjectId,
        subjectName: s.subject.name,
        score: s.score,
        competencyLevel: s.competencyLevel,
      })),
      mean,
    };
  });

  const ranked = withMeans
    .filter((r): r is typeof withMeans[number] & { mean: number } => r.mean !== null)
    .sort((a, b) => b.mean - a.mean);

  const rankByStudentId = new Map<string, number>();
  let currentRank = 0;
  let previousMean: number | null = null;

  ranked.forEach((r, index) => {
    if (r.mean !== previousMean) {
      currentRank = index + 1;
      previousMean = r.mean;
    }
    rankByStudentId.set(r.studentId, currentRank);
  });

  const results: StudentExamResult[] = withMeans
    .map((r) => ({ ...r, rank: rankByStudentId.get(r.studentId) ?? null }))
    .sort((a, b) => {
      if (a.rank === null && b.rank === null) {
        return a.studentName.localeCompare(b.studentName);
      }
      if (a.rank === null) return 1;
      if (b.rank === null) return -1;
      return a.rank - b.rank;
    });

  return { results, totalRanked: ranked.length };
}
