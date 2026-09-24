"use client";

import * as React from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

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
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ClassFormDialog } from "@/components/classes/class-form-dialog";
import { StreamsManager } from "@/components/classes/streams-manager";
import { useClasses, useDeleteClass } from "@/hooks/use-classes";
import { useMe } from "@/hooks/use-me";

export default function ClassesPage() {
  const { data: classes, isLoading, isError } = useClasses();
  const { data: me } = useMe();
  const deleteClass = useDeleteClass();
  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  const canWriteClasses = me?.role === "SCHOOL_ADMIN";
  const canWriteStreams = me?.role === "SCHOOL_ADMIN" || me?.role === "HOD";
  const columnCount = canWriteClasses ? 6 : 5;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Classes</h1>
        {canWriteClasses && (
          <ClassFormDialog mode="create" trigger={<Button>Add Class</Button>} />
        )}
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
            <AlertDescription>Failed to load classes.</AlertDescription>
          </Alert>
        )}

        {classes && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8" />
                <TableHead>Name</TableHead>
                <TableHead>Grade band</TableHead>
                <TableHead>Streams</TableHead>
                <TableHead>Students</TableHead>
                {canWriteClasses && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {classes.length === 0 && (
                <TableRow>
                  <TableCell colSpan={columnCount} className="text-muted-foreground">
                    No classes yet.
                  </TableCell>
                </TableRow>
              )}

              {classes.map((schoolClass) => (
                <React.Fragment key={schoolClass.id}>
                  <TableRow
                    className="cursor-pointer"
                    onClick={() =>
                      setExpandedId(expandedId === schoolClass.id ? null : schoolClass.id)
                    }
                  >
                    <TableCell>
                      {expandedId === schoolClass.id ? (
                        <ChevronDown className="size-4" />
                      ) : (
                        <ChevronRight className="size-4" />
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{schoolClass.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {schoolClass.gradeBand.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>{schoolClass.streamCount}</TableCell>
                    <TableCell>{schoolClass.studentCount}</TableCell>
                    {canWriteClasses && (
                      <TableCell
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex justify-end gap-2">
                          <ClassFormDialog
                            mode="edit"
                            classItem={schoolClass}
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
                            title="Delete class"
                            description={`Delete "${schoolClass.name}"? This cannot be undone.`}
                            onConfirm={() => deleteClass.mutateAsync(schoolClass.id)}
                          />
                        </div>
                      </TableCell>
                    )}
                  </TableRow>

                  {expandedId === schoolClass.id && (
                    <TableRow>
                      <TableCell colSpan={columnCount} className="p-0">
                        <StreamsManager classId={schoolClass.id} canWrite={canWriteStreams} />
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
