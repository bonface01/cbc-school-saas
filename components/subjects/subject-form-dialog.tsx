"use client";

import * as React from "react";
import type { GradeBand } from "@prisma/client";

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
import { useCreateSubject, useUpdateSubject, type Subject } from "@/hooks/use-subjects";
import { ApiError } from "@/lib/api/fetch";

const GRADE_BANDS: GradeBand[] = [
  "LOWER_PRIMARY",
  "UPPER_PRIMARY",
  "JUNIOR_SCHOOL",
  "SENIOR_SCHOOL",
];

interface SubjectFormDialogProps {
  mode: "create" | "edit";
  subject?: Subject;
  trigger: React.ReactNode;
}

export function SubjectFormDialog({ mode, subject, trigger }: SubjectFormDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState(subject?.name ?? "");
  const [gradeBand, setGradeBand] = React.useState<GradeBand | "">(
    subject?.gradeBand ?? ""
  );
  const [error, setError] = React.useState<string | null>(null);

  const createSubject = useCreateSubject();
  const updateSubject = useUpdateSubject();
  const pending = createSubject.isPending || updateSubject.isPending;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setName(subject?.name ?? "");
      setGradeBand(subject?.gradeBand ?? "");
      setError(null);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!gradeBand) {
      setError("Please select a grade band");
      return;
    }

    try {
      if (mode === "create") {
        await createSubject.mutateAsync({ name, gradeBand });
      } else if (subject) {
        await updateSubject.mutateAsync({ id: subject.id, name, gradeBand });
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
          <DialogTitle>{mode === "create" ? "Add Subject" : "Edit Subject"}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Create a new subject for this school."
              : "Update this subject's details."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="subject-name">Name</Label>
            <Input
              id="subject-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="subject-gradeband">Grade band</Label>
            <Select value={gradeBand} onValueChange={(v) => setGradeBand(v as GradeBand)}>
              <SelectTrigger id="subject-gradeband">
                <SelectValue placeholder="Select a grade band" />
              </SelectTrigger>
              <SelectContent>
                {GRADE_BANDS.map((band) => (
                  <SelectItem key={band} value={band}>
                    {band.replace("_", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving..." : mode === "create" ? "Create" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
