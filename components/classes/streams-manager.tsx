"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  useStreams,
  useCreateStream,
  useUpdateStream,
  useDeleteStream,
} from "@/hooks/use-streams";
import { ApiError } from "@/lib/api/fetch";

export function StreamsManager({
  classId,
  canWrite,
}: {
  classId: string;
  canWrite: boolean;
}) {
  const { data: streams, isLoading, isError } = useStreams(classId);
  const createStream = useCreateStream(classId);
  const updateStream = useUpdateStream(classId);
  const deleteStream = useDeleteStream(classId);

  const [newName, setNewName] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editName, setEditName] = React.useState("");

  async function handleAdd(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (!newName.trim()) return;

    try {
      await createStream.mutateAsync(newName.trim());
      setNewName("");
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to add stream");
    }
  }

  async function handleSaveEdit(id: string) {
    setFormError(null);

    try {
      await updateStream.mutateAsync({ id, name: editName.trim() });
      setEditingId(null);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to update stream");
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2 bg-muted/30 p-4">
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-6 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-muted/30 p-4">
        <Alert variant="destructive">
          <AlertDescription>Failed to load streams.</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col gap-3 bg-muted/30 p-4"
      onClick={(e) => e.stopPropagation()}
    >
      {formError && (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Stream</TableHead>
            {canWrite && <TableHead className="text-right">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {streams?.length === 0 && (
            <TableRow>
              <TableCell colSpan={canWrite ? 2 : 1} className="text-muted-foreground">
                No streams yet.
              </TableCell>
            </TableRow>
          )}
          {streams?.map((stream) => (
            <TableRow key={stream.id}>
              <TableCell>
                {editingId === stream.id ? (
                  <Input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="h-8"
                  />
                ) : (
                  stream.name
                )}
              </TableCell>
              {canWrite && (
                <TableCell className="text-right">
                  {editingId === stream.id ? (
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                      <Button size="sm" onClick={() => handleSaveEdit(stream.id)}>
                        Save
                      </Button>
                    </div>
                  ) : (
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingId(stream.id);
                          setEditName(stream.name);
                          setFormError(null);
                        }}
                      >
                        Edit
                      </Button>
                      <ConfirmDialog
                        trigger={
                          <Button size="sm" variant="destructive">
                            Delete
                          </Button>
                        }
                        title="Delete stream"
                        description={`Delete "${stream.name}"? This cannot be undone.`}
                        onConfirm={() => deleteStream.mutateAsync(stream.id)}
                      />
                    </div>
                  )}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {canWrite && (
        <form onSubmit={handleAdd} className="flex gap-2">
          <Input
            placeholder="New stream name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="h-8 max-w-xs"
          />
          <Button type="submit" size="sm" disabled={createStream.isPending}>
            {createStream.isPending ? "Adding..." : "Add stream"}
          </Button>
        </form>
      )}
    </div>
  );
}
