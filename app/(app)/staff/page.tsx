"use client";

import * as React from "react";
import Link from "next/link";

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
import { StaffFormDialog } from "@/components/staff/staff-form-dialog";
import { useUsers, useDeactivateUser } from "@/hooks/use-users";
import { useMe } from "@/hooks/use-me";

export default function StaffPage() {
  const [showInactive, setShowInactive] = React.useState(false);

  const { data: me } = useMe();
  const { data: staff, isLoading, isError } = useUsers({ includeInactive: showInactive });
  const deactivateUser = useDeactivateUser();

  const canWrite = me?.role === "SCHOOL_ADMIN";
  const columnCount = canWrite ? 4 : 3;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Staff</h1>
        {canWrite && <StaffFormDialog trigger={<Button>Add Staff</Button>} />}
      </div>

      <div className="mt-4 flex items-center gap-4">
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
            <AlertDescription>Failed to load staff.</AlertDescription>
          </Alert>
        )}

        {staff && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                {canWrite && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.length === 0 && (
                <TableRow>
                  <TableCell colSpan={columnCount} className="text-muted-foreground">
                    No staff found.
                  </TableCell>
                </TableRow>
              )}

              {staff.map((user) => {
                const isSelf = user.id === me?.id;

                return (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">
                      {user.role === "TEACHER" ? (
                        <Link href={`/staff/${user.id}`} className="hover:underline">
                          {user.name}
                        </Link>
                      ) : (
                        user.name
                      )}
                      {!user.isActive && (
                        <Badge variant="secondary" className="ml-2">
                          Inactive
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{user.role}</Badge>
                    </TableCell>
                    {canWrite && (
                      <TableCell className="text-right">
                        {user.isActive && (
                          <div title={isSelf ? "You cannot deactivate your own account" : undefined}>
                            <ConfirmDialog
                              trigger={
                                <Button size="sm" variant="destructive" disabled={isSelf}>
                                  Deactivate
                                </Button>
                              }
                              title="Deactivate staff member"
                              description={`Deactivate "${user.name}"? They will no longer be able to log in.`}
                              confirmLabel="Deactivate"
                              onConfirm={() => deactivateUser.mutateAsync(user.id)}
                            />
                          </div>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
