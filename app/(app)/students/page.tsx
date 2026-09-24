"use client";

import * as React from "react";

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
import { StudentFormDialog } from "@/components/students/student-form-dialog";
import { useStudents, useDeactivateStudent } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import { useStreams } from "@/hooks/use-streams";
import { useMe } from "@/hooks/use-me";

const PAGE_SIZE = 10;
const ALL = "ALL";

function StreamName({ classId, streamId }: { classId: string; streamId: string }) {
  const { data: streams } = useStreams(classId);
  return <>{streams?.find((s) => s.id === streamId)?.name ?? "-"}</>;
}

export default function StudentsPage() {
  const [classFilter, setClassFilter] = React.useState(ALL);
  const [streamFilter, setStreamFilter] = React.useState(ALL);
  const [showInactive, setShowInactive] = React.useState(false);
  const [page, setPage] = React.useState(0);

  const { data: classes } = useClasses();
  const { data: streamsForFilter } = useStreams(classFilter !== ALL ? classFilter : null);
  const { data: me } = useMe();
  const deactivateStudent = useDeactivateStudent();

  const { data: students, isLoading, isError } = useStudents({
    classId: classFilter !== ALL ? classFilter : undefined,
    streamId: streamFilter !== ALL ? streamFilter : undefined,
    includeInactive: showInactive,
  });

  const canWrite = me?.role === "SCHOOL_ADMIN" || me?.role === "HOD";

  const classNameById = React.useMemo(() => {
    const map = new Map<string, string>();
    classes?.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [classes]);

  React.useEffect(() => {
    setPage(0);
  }, [classFilter, streamFilter, showInactive]);

  function handleClassFilterChange(value: string) {
    setClassFilter(value);
    setStreamFilter(ALL);
  }

  const totalPages = students ? Math.max(1, Math.ceil(students.length / PAGE_SIZE)) : 1;
  const pageItems = students?.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE) ?? [];
  const columnCount = canWrite ? 6 : 5;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Students</h1>
        {canWrite && (
          <StudentFormDialog mode="create" trigger={<Button>Add Student</Button>} />
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Class:</span>
          <Select value={classFilter} onValueChange={handleClassFilterChange}>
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
          <span className="text-sm text-muted-foreground">Stream:</span>
          <Select
            value={streamFilter}
            onValueChange={setStreamFilter}
            disabled={classFilter === ALL}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All streams</SelectItem>
              {streamsForFilter?.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
            className="size-4"
          />
          Show inactive
        </label>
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
            <AlertDescription>Failed to load students.</AlertDescription>
          </Alert>
        )}

        {students && (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Admission No.</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Stream</TableHead>
                  <TableHead>Grade band</TableHead>
                  {canWrite && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageItems.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={columnCount} className="text-muted-foreground">
                      No students found.
                    </TableCell>
                  </TableRow>
                )}

                {pageItems.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell className="font-medium">
                      {student.name}
                      {!student.isActive && (
                        <Badge variant="secondary" className="ml-2">
                          Inactive
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{student.admissionNumber}</TableCell>
                    <TableCell>{classNameById.get(student.classId) ?? "-"}</TableCell>
                    <TableCell>
                      <StreamName classId={student.classId} streamId={student.streamId} />
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{student.gradeBand.replace("_", " ")}</Badge>
                    </TableCell>
                    {canWrite && (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <StudentFormDialog
                            mode="edit"
                            student={student}
                            trigger={
                              <Button size="sm" variant="outline">
                                Edit
                              </Button>
                            }
                          />
                          {student.isActive && (
                            <ConfirmDialog
                              trigger={
                                <Button size="sm" variant="destructive">
                                  Deactivate
                                </Button>
                              }
                              title="Deactivate student"
                              description={`Deactivate "${student.name}"? Their records are kept, but they'll no longer show in the active roster.`}
                              confirmLabel="Deactivate"
                              onConfirm={() => deactivateStudent.mutateAsync(student.id)}
                            />
                          )}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {students.length > PAGE_SIZE && (
              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Page {page + 1} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page === 0}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page >= totalPages - 1}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
