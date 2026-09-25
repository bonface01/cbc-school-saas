"use client";

import { useParams } from "next/navigation";

import { Button } from "@/components/ui/button";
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

import { useExam } from "@/hooks/use-exams";
import { useClasses } from "@/hooks/use-classes";
import { useExamResults } from "@/hooks/use-exam-results";

export default function ExamResultsPage() {
  const { examId } = useParams<{ examId: string }>();

  const { data: exam } = useExam(examId);
  const { data: classes } = useClasses();
  const { data, isLoading, isError } = useExamResults(examId);

  const schoolClass = classes?.find((c) => c.id === exam?.classId) ?? null;

  if (!exam) {
    return <Skeleton className="h-40 w-full" />;
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{exam.name} &mdash; Results</h1>
          <p className="text-sm text-muted-foreground">
            {schoolClass?.name ?? "..."} &middot; {exam.term.replace("_", " ")} &middot;{" "}
            {exam.academicYear}
          </p>
        </div>
        <Button asChild variant="outline">
          <a href={`/api/exams/${examId}/report-cards`}>Download All (Bulk PDF)</a>
        </Button>
      </div>

      <div className="mt-6">
        {isLoading && (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}

        {isError && (
          <Alert variant="destructive">
            <AlertDescription>Failed to load results.</AlertDescription>
          </Alert>
        )}

        {data && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rank</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Admission No.</TableHead>
                <TableHead>Mean</TableHead>
                <TableHead>Report Card</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.results.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground">
                    No students in this class.
                  </TableCell>
                </TableRow>
              )}

              {data.results.map((result) => (
                <TableRow key={result.studentId}>
                  <TableCell>
                    {result.rank !== null
                      ? `${result.rank} / ${data.totalRanked}`
                      : "—"}
                  </TableCell>
                  <TableCell className="font-medium">{result.studentName}</TableCell>
                  <TableCell>{result.admissionNumber}</TableCell>
                  <TableCell>
                    {result.mean !== null ? result.mean.toFixed(1) : "—"}
                  </TableCell>
                  <TableCell>
                    <Button asChild size="sm" variant="outline">
                      <a href={`/api/exams/${examId}/results/${result.studentId}/report-card`}>
                        Download
                      </a>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
