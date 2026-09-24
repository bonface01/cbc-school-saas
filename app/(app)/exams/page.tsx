"use client";

import * as React from "react";
import Link from "next/link";
import type { Term } from "@prisma/client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ExamFormDialog } from "@/components/exams/exam-form-dialog";
import { useExams, useDeleteExam } from "@/hooks/use-exams";
import { useClasses } from "@/hooks/use-classes";
import { useMe } from "@/hooks/use-me";

const ALL = "ALL";
const TERMS: Term[] = ["TERM_1", "TERM_2", "TERM_3"];

export default function ExamsPage() {
  const [classFilter, setClassFilter] = React.useState(ALL);
  const [termFilter, setTermFilter] = React.useState(ALL);

  const { data: classes } = useClasses();
  const { data: me } = useMe();
  const { data: exams, isLoading, isError } = useExams({
    classId: classFilter !== ALL ? classFilter : undefined,
    term: termFilter !== ALL ? (termFilter as Term) : undefined,
  });
  const deleteExam = useDeleteExam();

  const canWrite = me?.role === "SCHOOL_ADMIN" || me?.role === "HOD";

  const classNameById = React.useMemo(() => {
    const map = new Map<string, string>();
    classes?.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [classes]);

  const columnCount = canWrite ? 6 : 5;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Exams</h1>
        {canWrite && <ExamFormDialog trigger={<Button>Add Exam</Button>} />}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Class:</span>
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All classes</SelectItem>
              {classes?.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Term:</span>
          <Select value={termFilter} onValueChange={setTermFilter}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All terms</SelectItem>
              {TERMS.map((t) => (
                <SelectItem key={t} value={t}>
                  {t.replace("_", " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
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
            <AlertDescription>Failed to load exams.</AlertDescription>
          </Alert>
        )}

        {exams && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Term</TableHead>
                <TableHead>Year</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Links</TableHead>
                {canWrite && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {exams.length === 0 && (
                <TableRow>
                  <TableCell colSpan={columnCount} className="text-muted-foreground">
                    No exams yet.
                  </TableCell>
                </TableRow>
              )}

              {exams.map((exam) => (
                <TableRow key={exam.id}>
                  <TableCell className="font-medium">{exam.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{exam.term.replace("_", " ")}</Badge>
                  </TableCell>
                  <TableCell>{exam.academicYear}</TableCell>
                  <TableCell>{classNameById.get(exam.classId) ?? "-"}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/exams/${exam.id}/scores`}>Scores</Link>
                      </Button>
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/exams/${exam.id}/results`}>Results</Link>
                      </Button>
                    </div>
                  </TableCell>
                  {canWrite && (
                    <TableCell className="text-right">
                      <ConfirmDialog
                        trigger={
                          <Button size="sm" variant="destructive">
                            Delete
                          </Button>
                        }
                        title="Delete exam"
                        description={`Delete "${exam.name}"? This cannot be undone.`}
                        onConfirm={() => deleteExam.mutateAsync(exam.id)}
                      />
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
