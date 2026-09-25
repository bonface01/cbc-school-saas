"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUsers } from "@/hooks/use-users";
import { useMe } from "@/hooks/use-me";
import { useClasses } from "@/hooks/use-classes";
import { useSubjects } from "@/hooks/use-subjects";
import {
  useTeacherAssignmentsForTeacher,
  useCreateTeacherAssignment,
  useDeleteTeacherAssignment,
} from "@/hooks/use-teacher-assignments";
import { ApiError } from "@/lib/api/fetch";

export default function StaffAssignmentsPage() {
  const { userId } = useParams<{ userId: string }>();

  const { data: me } = useMe();
  const { data: staff, isLoading: staffLoading } = useUsers({ includeInactive: true });
  const { data: classes } = useClasses();
  const { data: assignments, isLoading: assignmentsLoading } =
    useTeacherAssignmentsForTeacher(userId);

  const [classId, setClassId] = React.useState("");
  const [subjectId, setSubjectId] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const createAssignment = useCreateTeacherAssignment();
  const deleteAssignment = useDeleteTeacherAssignment();

  const teacher = staff?.find((u) => u.id === userId);
  const canWrite = me?.role === "SCHOOL_ADMIN" || me?.role === "HOD";

  const selectedClass = classes?.find((c) => c.id === classId) ?? null;
  const { data: subjectsForClass } = useSubjects(selectedClass?.gradeBand ?? "ALL");

  const classNameById = React.useMemo(() => {
    const map = new Map<string, string>();
    classes?.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [classes]);

  const subjectNameById = React.useMemo(() => {
    const map = new Map<string, string>();
    subjectsForClass?.forEach((s) => map.set(s.id, s.name));
    return map;
  }, [subjectsForClass]);

  const assignedSubjectIdsForClass = React.useMemo(
    () =>
      new Set(
        (assignments ?? []).filter((a) => a.classId === classId).map((a) => a.subjectId)
      ),
    [assignments, classId]
  );

  const availableSubjects = subjectsForClass?.filter(
    (s) => !assignedSubjectIdsForClass.has(s.id)
  );

  function handleClassChange(newClassId: string) {
    setClassId(newClassId);
    setSubjectId("");
    setError(null);
  }

  async function handleAdd(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!classId || !subjectId) {
      setError("Please select a class and subject");
      return;
    }

    try {
      await createAssignment.mutateAsync({ userId, subjectId, classId });
      setSubjectId("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    }
  }

  if (staffLoading) {
    return <Skeleton className="h-40 w-full" />;
  }

  if (!teacher || teacher.role !== "TEACHER") {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          This staff member was not found or does not have teaching assignments.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div>
      <Link href="/staff" className="text-sm text-muted-foreground hover:underline">
        &larr; Back to Staff
      </Link>

      <div className="mt-2">
        <h1 className="text-2xl font-bold">{teacher.name}</h1>
        <p className="text-sm text-muted-foreground">{teacher.email}</p>
      </div>

      <h2 className="mt-6 text-lg font-semibold">Subject / Class Assignments</h2>

      <div className="mt-4">
        {assignmentsLoading && (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}

        {assignments && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Class</TableHead>
                <TableHead>Subject</TableHead>
                {canWrite && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {assignments.length === 0 && (
                <TableRow>
                  <TableCell colSpan={canWrite ? 3 : 2} className="text-muted-foreground">
                    No assignments yet.
                  </TableCell>
                </TableRow>
              )}

              {assignments.map((assignment) => (
                <TableRow key={assignment.id}>
                  <TableCell>{classNameById.get(assignment.classId) ?? "-"}</TableCell>
                  <TableCell>
                    <AssignmentSubjectName
                      classId={assignment.classId}
                      subjectId={assignment.subjectId}
                    />
                  </TableCell>
                  {canWrite && (
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={deleteAssignment.isPending}
                        onClick={() => deleteAssignment.mutate(assignment.id)}
                      >
                        Remove
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {canWrite && (
        <form onSubmit={handleAdd} className="mt-6 flex flex-wrap items-end gap-4">
          {error && (
            <Alert variant="destructive" className="w-full">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <span className="text-sm text-muted-foreground">Class</span>
            <Select value={classId} onValueChange={handleClassChange}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Select a class" />
              </SelectTrigger>
              <SelectContent>
                {classes?.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm text-muted-foreground">Subject</span>
            <Select value={subjectId} onValueChange={setSubjectId} disabled={!classId}>
              <SelectTrigger className="w-48">
                <SelectValue
                  placeholder={classId ? "Select a subject" : "Select a class first"}
                />
              </SelectTrigger>
              <SelectContent>
                {availableSubjects?.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button type="submit" disabled={createAssignment.isPending}>
            {createAssignment.isPending ? "Adding..." : "Add Assignment"}
          </Button>
        </form>
      )}
    </div>
  );
}

function AssignmentSubjectName({
  classId,
  subjectId,
}: {
  classId: string;
  subjectId: string;
}) {
  const { data: classes } = useClasses();
  const schoolClass = classes?.find((c) => c.id === classId);
  const { data: subjects } = useSubjects(schoolClass?.gradeBand ?? "ALL");
  return <>{subjects?.find((s) => s.id === subjectId)?.name ?? "-"}</>;
}
