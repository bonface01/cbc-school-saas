"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SchoolOverview {
  totalStudents: number;
  totalClasses: number;
  totalStaff: number;
  academicYear: number;
  examsThisYear: number;
}

export default function DashboardPage() {
  const [data, setData] = React.useState<SchoolOverview | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;

    fetch("/api/dashboard/school-overview")
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Failed to load dashboard");
        return body as SchoolOverview;
      })
      .then((body) => {
        if (!cancelled) setData(body);
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return <p className="text-destructive">{error}</p>;
  }

  if (!data) {
    return <p className="text-muted-foreground">Loading...</p>;
  }

  const stats = [
    { label: "Total Students", value: data.totalStudents },
    { label: "Total Classes", value: data.totalClasses },
    { label: "Total Staff", value: data.totalStaff },
    { label: `Exams (${data.academicYear})`, value: data.examsThisYear },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold">Dashboard</h1>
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
    </div>
  );
}
