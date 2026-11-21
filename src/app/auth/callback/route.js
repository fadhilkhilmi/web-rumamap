import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
import { dashboardPathForRole } from "../../../lib/auth/validation";

export async function GET(request) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=confirmation", request.url),
    );
  }

  try {
    const { supabase } = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error || !data.user) {
      return NextResponse.redirect(
        new URL("/login?error=confirmation", request.url),
      );
    }

    const profile = await prisma.profile.findUnique({
      where: { authUserId: data.user.id },
      select: { role: true, status: true },
    });

    const destination =
      profile?.status === "ACTIVE"
        ? dashboardPathForRole(profile.role)
        : null;

    if (!destination) {
      await supabase.auth.signOut({ scope: "local" });
      return NextResponse.redirect(
        new URL("/login?error=profile", request.url),
      );
    }

    const response = NextResponse.redirect(new URL(destination, request.url));
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("Supabase email confirmation failed.", {
      code: error.code ?? error.name ?? "unknown",
    });
    return NextResponse.redirect(
      new URL("/login?error=confirmation", request.url),
    );
  }
}
