"use client";

import * as React from "react";
import type { Term } from "@prisma/client";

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
import { useCreateExam } from "@/hooks/use-exams";
import { useClasses } from "@/hooks/use-classes";
import { ApiError } from "@/lib/api/fetch";

const TERMS: Term[] = ["TERM_1", "TERM_2", "TERM_3"];

interface ExamFormDialogProps {
  trigger: React.ReactNode;
}

export function ExamFormDialog({ trigger }: ExamFormDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [term, setTerm] = React.useState<Term | "">("");
  const [academicYear, setAcademicYear] = React.useState(
    String(new Date().getFullYear())
  );
  const [classId, setClassId] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const { data: classes } = useClasses();
  const createExam = useCreateExam();

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setName("");
      setTerm("");
      setAcademicYear(String(new Date().getFullYear()));
      setClassId("");
      setError(null);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!term) {
      setError("Please select a term");
      return;
    }
    if (!classId) {
      setError("Please select a class");
      return;
    }

    const year = Number(academicYear);
    if (!Number.isInteger(year)) {
      setError("Academic year must be a whole number");
      return;
    }

    try {
      await createExam.mutateAsync({ name, term, academicYear: year, classId });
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
          <DialogTitle>Add Exam</DialogTitle>
          <DialogDescription>Create a new exam for a class.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="exam-name">Name</Label>
            <Input
              id="exam-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="exam-term">Term</Label>
            <Select value={term} onValueChange={(v) => setTerm(v as Term)}>
              <SelectTrigger id="exam-term">
                <SelectValue placeholder="Select a term" />
              </SelectTrigger>
              <SelectContent>
                {TERMS.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t.replace("_", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="exam-year">Academic year</Label>
            <Input
              id="exam-year"
              type="number"
              required
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="exam-class">Class</Label>
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger id="exam-class">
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

          <DialogFooter>
            <Button type="submit" disabled={createExam.isPending}>
              {createExam.isPending ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
