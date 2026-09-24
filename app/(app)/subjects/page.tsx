"use client";

import * as React from "react";
import type { GradeBand } from "@prisma/client";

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
import { SubjectFormDialog } from "@/components/subjects/subject-form-dialog";
import { useSubjects, useDeleteSubject } from "@/hooks/use-subjects";
import { useMe } from "@/hooks/use-me";

const GRADE_BAND_FILTERS: Array<GradeBand | "ALL"> = [
  "ALL",
  "LOWER_PRIMARY",
  "UPPER_PRIMARY",
  "JUNIOR_SCHOOL",
  "SENIOR_SCHOOL",
];

export default function SubjectsPage() {
  const [gradeBandFilter, setGradeBandFilter] = React.useState<GradeBand | "ALL">("ALL");
  const { data: subjects, isLoading, isError } = useSubjects(gradeBandFilter);
  const { data: me } = useMe();
  const deleteSubject = useDeleteSubject();

  const canWrite = me?.role === "SCHOOL_ADMIN";
  const columnCount = canWrite ? 3 : 2;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Subjects</h1>
        {canWrite && (
          <SubjectFormDialog mode="create" trigger={<Button>Add Subject</Button>} />
        )}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Grade band:</span>
        <Select
          value={gradeBandFilter}
          onValueChange={(v) => setGradeBandFilter(v as GradeBand | "ALL")}
        >
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {GRADE_BAND_FILTERS.map((band) => (
              <SelectItem key={band} value={band}>
                {band === "ALL" ? "All grade bands" : band.replace("_", " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-6">
        {isLoading && (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}

        {isError && (
          <Alert variant="destructive">
            <AlertDescription>Failed to load subjects.</AlertDescription>
          </Alert>
        )}

        {subjects && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Grade band</TableHead>
                {canWrite && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {subjects.length === 0 && (
                <TableRow>
                  <TableCell colSpan={columnCount} className="text-muted-foreground">
                    No subjects yet.
                  </TableCell>
                </TableRow>
              )}

              {subjects.map((subject) => (
                <TableRow key={subject.id}>
                  <TableCell className="font-medium">{subject.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{subject.gradeBand.replace("_", " ")}</Badge>
                  </TableCell>
                  {canWrite && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <SubjectFormDialog
                          mode="edit"
                          subject={subject}
                          trigger={
                            <Button size="sm" variant="outline">
                              Edit
                            </Button>
                          }
                        />
                        <ConfirmDialog
                          trigger={
                            <Button size="sm" variant="destructive">
                              Delete
                            </Button>
                          }
                          title="Delete subject"
                          description={`Delete "${subject.name}"? This cannot be undone.`}
                          onConfirm={() => deleteSubject.mutateAsync(subject.id)}
                        />
                      </div>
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
