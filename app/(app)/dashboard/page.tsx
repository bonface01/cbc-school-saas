"use client";

import * as React from "react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { useMe } from "@/hooks/use-me";
import { useSchoolOverview, useTeacherOverview } from "@/hooks/use-dashboard";

function SchoolOverviewDashboard() {
  const { data, isLoading, isError } = useSchoolOverview();

  if (isLoading) {
    return (
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Alert variant="destructive" className="mt-6">
        <AlertDescription>Failed to load dashboard.</AlertDescription>
      </Alert>
    );
  }

  const stats = [
    { label: "Total Students", value: data.totalStudents },
    { label: "Total Classes", value: data.totalClasses },
    { label: "Total Staff", value: data.totalStaff },
    { label: `Exams (${data.academicYear})`, value: data.examsThisYear },
  ];

  return (
    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.label}>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {stat.label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stat.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function TeacherDashboard() {
  const { data: assignments, isLoading, isError } = useTeacherOverview();

  if (isLoading) {
    return (
      <div className="mt-6 flex flex-col gap-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (isError || !assignments) {
    return (
      <Alert variant="destructive" className="mt-6">
        <AlertDescription>Failed to load dashboard.</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="mt-6">
      <h2 className="text-lg font-semibold">My Classes &amp; Subjects</h2>
      <p className="text-sm text-muted-foreground">
        Pending scoring counts exams you haven&apos;t submitted scores for yet
        (or haven&apos;t finished submitting for every student).
      </p>

      <div className="mt-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Class</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead>Pending Scoring</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assignments.length === 0 && (
              <TableRow>
                <TableCell colSpan={3} className="text-muted-foreground">
                  You have no class/subject assignments yet.
                </TableCell>
              </TableRow>
            )}

            {assignments.map((assignment) => (
              <TableRow key={assignment.id}>
                <TableCell className="font-medium">{assignment.className}</TableCell>
                <TableCell>{assignment.subjectName}</TableCell>
                <TableCell>
                  {!assignment.isGradedBand ? (
                    <span className="text-sm text-muted-foreground">
                      Scoring not available
                    </span>
                  ) : assignment.pendingExamCount > 0 ? (
                    <Badge variant="destructive">
                      {assignment.pendingExamCount} exam
                      {assignment.pendingExamCount === 1 ? "" : "s"}
                    </Badge>
                  ) : (
                    <Badge variant="secondary">All caught up</Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <p className="mt-4 text-sm text-muted-foreground">
        Head to <Link href="/exams" className="underline">Exams</Link> to enter scores.
      </p>
    </div>
  );
}

export default function DashboardPage() {
  const { data: me, isLoading: meLoading } = useMe();

  return (
    <div>
      <h1 className="text-2xl font-bold">Dashboard</h1>
      {meLoading && <Skeleton className="mt-6 h-28 w-full" />}
      {me?.role === "TEACHER" ? <TeacherDashboard /> : me && <SchoolOverviewDashboard />}
    </div>
  );
}
