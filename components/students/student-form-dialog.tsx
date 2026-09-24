"use client";

import * as React from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateStudent, useUpdateStudent, type Student } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import { useStreams } from "@/hooks/use-streams";
import { ApiError } from "@/lib/api/fetch";

interface StudentFormDialogProps {
  mode: "create" | "edit";
  student?: Student;
  trigger: React.ReactNode;
}

export function StudentFormDialog({ mode, student, trigger }: StudentFormDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState(student?.name ?? "");
  const [admissionNumber, setAdmissionNumber] = React.useState(
    student?.admissionNumber ?? ""
  );
  const [classId, setClassId] = React.useState(student?.classId ?? "");
  const [streamId, setStreamId] = React.useState(student?.streamId ?? "");
  const [error, setError] = React.useState<string | null>(null);

  const { data: classes } = useClasses();
  const { data: streams } = useStreams(classId || null);

  const createStudent = useCreateStudent();
  const updateStudent = useUpdateStudent();
  const pending = createStudent.isPending || updateStudent.isPending;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setName(student?.name ?? "");
      setAdmissionNumber(student?.admissionNumber ?? "");
      setClassId(student?.classId ?? "");
      setStreamId(student?.streamId ?? "");
      setError(null);
    }
  }

  function handleClassChange(newClassId: string) {
    setClassId(newClassId);
    // The old stream belongs to the old class, so it's no longer valid
    // once the class changes (unless we're back on the original class).
    setStreamId(newClassId === student?.classId ? student?.streamId ?? "" : "");
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!classId || !streamId) {
      setError("Please select a class and stream");
      return;
    }

    try {
      if (mode === "create") {
        await createStudent.mutateAsync({ name, admissionNumber, classId, streamId });
      } else if (student) {
        await updateStudent.mutateAsync({
          id: student.id,
          name,
          admissionNumber,
          classId,
          streamId,
        });
      }
      setOpen(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Add Student" : "Edit Student"}</DialogTitle>
          <DialogDescription>
            {mode === "create" ? "Enroll a new student." : "Update this student's details."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="student-name">Name</Label>
            <Input
              id="student-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="student-admission">Admission number</Label>
            <Input
              id="student-admission"
              required
              value={admissionNumber}
              onChange={(e) => setAdmissionNumber(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="student-class">Class</Label>
            <Select value={classId} onValueChange={handleClassChange}>
              <SelectTrigger id="student-class">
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
            <Label htmlFor="student-stream">Stream</Label>
            <Select value={streamId} onValueChange={setStreamId} disabled={!classId}>
              <SelectTrigger id="student-stream">
                <SelectValue
                  placeholder={classId ? "Select a stream" : "Select a class first"}
                />
              </SelectTrigger>
              <SelectContent>
                {streams?.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving..." : mode === "create" ? "Enroll" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
