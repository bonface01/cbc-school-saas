"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CompetencyBadge } from "@/components/scores/competency-badge";

import { useExam } from "@/hooks/use-exams";
import { useClasses } from "@/hooks/use-classes";
import { useSubjects } from "@/hooks/use-subjects";
import { useStudents } from "@/hooks/use-students";
import { useMe } from "@/hooks/use-me";
import { useScores, useCreateScore, useUpdateScore } from "@/hooks/use-scores";
import { useTeacherAssignmentsForClass } from "@/hooks/use-teacher-assignments";
import { computeCompetencyLevel, GRADED_GRADE_BANDS } from "@/lib/grading";
import { ApiError } from "@/lib/api/fetch";

interface RowState {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  existingScoreId: string | null;
  value: string;
  error: string | null;
  saving: boolean;
  saved: boolean;
}

const MIN_SCORE = 0;
const MAX_SCORE = 100;

export default function ExamScoresPage() {
  const { examId } = useParams<{ examId: string }>();

  const { data: exam } = useExam(examId);
  const { data: classes } = useClasses();
  const { data: me } = useMe();

  const schoolClass = React.useMemo(
    () => classes?.find((c) => c.id === exam?.classId) ?? null,
    [classes, exam]
  );

  const { data: subjects } = useSubjects(schoolClass?.gradeBand ?? "ALL");
  const [subjectId, setSubjectId] = React.useState("");

  const { data: students, isLoading: studentsLoading } = useStudents({
    classId: exam?.classId ?? "__pending__",
  });
  const { data: existingScores, isLoading: scoresLoading } = useScores(
    examId,
    subjectId || null
  );

  const isSchoolAdminOrHod = me?.role === "SCHOOL_ADMIN" || me?.role === "HOD";
  const { data: myAssignments } = useTeacherAssignmentsForClass(
    me?.role === "TEACHER" ? me.id : null,
    exam?.classId ?? null
  );

  const isAssignedToSubject =
    !!subjectId && !!myAssignments?.some((a) => a.subjectId === subjectId);
  const canEdit = isSchoolAdminOrHod || isAssignedToSubject;
  const isGradedBand = schoolClass
    ? GRADED_GRADE_BANDS.includes(schoolClass.gradeBand)
    : true;

  const createScore = useCreateScore(examId);
  const updateScore = useUpdateScore(examId);

  const [rows, setRows] = React.useState<RowState[]>([]);
  const [summary, setSummary] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!students || !subjectId) {
      setRows([]);
      return;
    }

    const scoreByStudent = new Map((existingScores ?? []).map((s) => [s.studentId, s]));

    setRows(
      students.map((student) => {
        const existing = scoreByStudent.get(student.id);
        return {
          studentId: student.id,
          studentName: student.name,
          admissionNumber: student.admissionNumber,
          existingScoreId: existing?.id ?? null,
          value: existing ? String(existing.score) : "",
          error: null,
          saving: false,
          saved: false,
        };
      })
    );
    setSummary(null);
  }, [students, subjectId, existingScores]);

  function updateRowValue(studentId: string, value: string) {
    setRows((prev) =>
      prev.map((r) =>
        r.studentId === studentId ? { ...r, value, error: null, saved: false } : r
      )
    );
  }

  function computeLiveLevel(row: RowState): string | null {
    if (row.value === "" || !schoolClass || !isGradedBand) return null;
    const num = Number(row.value);
    if (!Number.isFinite(num) || num < MIN_SCORE || num > MAX_SCORE) return null;

    try {
      return computeCompetencyLevel(schoolClass.gradeBand, num);
    } catch {
      return null;
    }
  }

  async function handleSaveAll() {
    setSummary(null);
    const toSave = rows.filter((r) => r.value !== "");
    if (toSave.length === 0) return;

    setRows((prev) =>
      prev.map((r) => (r.value !== "" ? { ...r, saving: true, error: null } : r))
    );

    const results = await Promise.allSettled(
      toSave.map(async (row) => {
        const num = Number(row.value);
        if (row.existingScoreId) {
          await updateScore.mutateAsync({ id: row.existingScoreId, score: num });
        } else {
          await createScore.mutateAsync({ studentId: row.studentId, subjectId, score: num });
        }
        return row.studentId;
      })
    );

    let succeeded = 0;
    let failed = 0;

    setRows((prev) =>
      prev.map((r) => {
        if (r.value === "") return r;
        const idx = toSave.findIndex((t) => t.studentId === r.studentId);
        const result = results[idx];

        if (result.status === "fulfilled") {
          succeeded += 1;
          return { ...r, saving: false, saved: true, error: null };
        }

        failed += 1;
        const err = result.reason;
        return {
          ...r,
          saving: false,
          saved: false,
          error: err instanceof ApiError ? err.message : "Failed to save",
        };
      })
    );

    setSummary(
      failed === 0
        ? `Saved ${succeeded} score${succeeded === 1 ? "" : "s"}.`
        : `Saved ${succeeded}, failed ${failed}. See row errors below.`
    );
  }

  const saving = rows.some((r) => r.saving);

  if (!exam) {
    return <Skeleton className="h-40 w-full" />;
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{exam.name}</h1>
          <p className="text-sm text-muted-foreground">
            {schoolClass?.name ?? "..."} &middot; {exam.term.replace("_", " ")} &middot;{" "}
            {exam.academicYear}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href={`/exams/${examId}/results`}>View Results</Link>
        </Button>
      </div>

      <div className="mt-6 flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Subject:</span>
        <Select value={subjectId} onValueChange={setSubjectId}>
          <SelectTrigger className="w-56">
            <SelectValue placeholder="Select a subject" />
          </SelectTrigger>
          <SelectContent>
            {subjects?.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {subjectId && !isGradedBand && (
        <Alert variant="destructive" className="mt-4">
          <AlertDescription>
            Scoring is not yet supported for the {schoolClass?.gradeBand.replace("_", " ")}{" "}
            grade band.
          </AlertDescription>
        </Alert>
      )}

      {subjectId && isGradedBand && !canEdit && (
        <Alert className="mt-4">
          <AlertDescription>
            You are not assigned to teach this subject for this class. You can view
            existing scores below, but cannot edit them.
          </AlertDescription>
        </Alert>
      )}

      {summary && (
        <Alert className="mt-4">
          <AlertDescription>{summary}</AlertDescription>
        </Alert>
      )}

      {subjectId && (studentsLoading || scoresLoading) && (
        <div className="mt-6 flex flex-col gap-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      )}

      {subjectId && !studentsLoading && !scoresLoading && (
        <div className="mt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Admission No.</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Competency</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground">
                    No students in this class.
                  </TableCell>
                </TableRow>
              )}

              {rows.map((row) => (
                <TableRow key={row.studentId}>
                  <TableCell className="font-medium">
                    {row.studentName}
                    {row.saved && (
                      <span className="ml-2 text-xs text-green-600 dark:text-green-400">
                        Saved
                      </span>
                    )}
                  </TableCell>
                  <TableCell>{row.admissionNumber}</TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <Input
                        type="number"
                        min={MIN_SCORE}
                        max={MAX_SCORE}
                        className="h-8 w-24"
                        value={row.value}
                        disabled={!canEdit || !isGradedBand}
                        onChange={(e) => updateRowValue(row.studentId, e.target.value)}
                      />
                      {row.error && (
                        <span className="text-xs text-destructive">{row.error}</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <CompetencyBadge level={computeLiveLevel(row)} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {canEdit && isGradedBand && rows.length > 0 && (
            <div className="mt-4">
              <Button onClick={handleSaveAll} disabled={saving}>
                {saving ? "Saving..." : "Save All"}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
