import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";
import {
  signAuthToken,
  AUTH_COOKIE_NAME,
  AUTH_TOKEN_TTL_SECONDS,
} from "@/lib/auth/jwt";

interface LoginBody {
  email?: string;
  password?: string;
}

export async function POST(request: Request) {
  let body: LoginBody;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { email, password } = body;

  if (!email || !password) {
    return NextResponse.json(
      { error: "email and password are required" },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    return NextResponse.json(
      { error: "Invalid email or password" },
      { status: 401 }
    );
  }

  const passwordValid = await verifyPassword(password, user.password);

  // Deliberately the same generic message as a bad password, so a login
  // attempt can't be used to probe whether an account was deactivated.
  if (!passwordValid || !user.isActive) {
    return NextResponse.json(
      { error: "Invalid email or password" },
      { status: 401 }
    );
  }

  const token = signAuthToken({
    userId: user.id,
    schoolId: user.schoolId,
    role: user.role,
  });

  // Primary auth storage is an httpOnly cookie — inaccessible to JS,
  // so it can't be read by an XSS payload the way localStorage could.
  // The token is also returned in the JSON body for non-browser API
  // clients (scripts, tests) that can't rely on cookie jars.
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: AUTH_TOKEN_TTL_SECONDS,
  });

  return NextResponse.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      schoolId: user.schoolId,
    },
  });
}
