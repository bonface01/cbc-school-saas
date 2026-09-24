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
import { useCreateClass, useUpdateClass, type SchoolClass } from "@/hooks/use-classes";
import { ApiError } from "@/lib/api/fetch";

const GRADE_BANDS: GradeBand[] = [
  "LOWER_PRIMARY",
  "UPPER_PRIMARY",
  "JUNIOR_SCHOOL",
  "SENIOR_SCHOOL",
];

interface ClassFormDialogProps {
  mode: "create" | "edit";
  classItem?: SchoolClass;
  trigger: React.ReactNode;
}

export function ClassFormDialog({ mode, classItem, trigger }: ClassFormDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState(classItem?.name ?? "");
  const [gradeBand, setGradeBand] = React.useState<GradeBand | "">(
    classItem?.gradeBand ?? ""
  );
  const [error, setError] = React.useState<string | null>(null);

  const createClass = useCreateClass();
  const updateClass = useUpdateClass();
  const pending = createClass.isPending || updateClass.isPending;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setName(classItem?.name ?? "");
      setGradeBand(classItem?.gradeBand ?? "");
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
        await createClass.mutateAsync({ name, gradeBand });
      } else if (classItem) {
        await updateClass.mutateAsync({ id: classItem.id, name, gradeBand });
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
          <DialogTitle>{mode === "create" ? "Add Class" : "Edit Class"}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Create a new class for this school."
              : "Update this class's details."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="class-name">Name</Label>
            <Input
              id="class-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="class-gradeband">Grade band</Label>
            <Select value={gradeBand} onValueChange={(v) => setGradeBand(v as GradeBand)}>
              <SelectTrigger id="class-gradeband">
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
