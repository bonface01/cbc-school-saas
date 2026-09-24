"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface FormState {
  schoolName: string;
  subdomain: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

const initialState: FormState = {
  schoolName: "",
  subdomain: "",
  adminName: "",
  adminEmail: "",
  adminPassword: "",
};

export default function RegisterSchoolPage() {
  const router = useRouter();
  const [form, setForm] = React.useState<FormState>(initialState);
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  function updateField(field: keyof FormState) {
    return (event: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [field]: event.target.value }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/schools/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Registration failed");
        return;
      }

      router.push("/login");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Register your school</CardTitle>
          <CardDescription>
            Creates your school and its first admin account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="flex flex-col gap-2">
              <Label htmlFor="schoolName">School name</Label>
              <Input
                id="schoolName"
                required
                value={form.schoolName}
                onChange={updateField("schoolName")}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="subdomain">Subdomain</Label>
              <Input
                id="subdomain"
                placeholder="e.g. green-valley"
                required
                value={form.subdomain}
                onChange={updateField("subdomain")}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="adminName">Admin name</Label>
              <Input
                id="adminName"
                required
                value={form.adminName}
                onChange={updateField("adminName")}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="adminEmail">Admin email</Label>
              <Input
                id="adminEmail"
                type="email"
                autoComplete="email"
                required
                value={form.adminEmail}
                onChange={updateField("adminEmail")}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="adminPassword">Admin password</Label>
              <Input
                id="adminPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={form.adminPassword}
                onChange={updateField("adminPassword")}
              />
            </div>

            <Button type="submit" disabled={submitting} className="mt-2">
              {submitting ? "Registering..." : "Register school"}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/login" className="underline underline-offset-4">
                Sign in
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
