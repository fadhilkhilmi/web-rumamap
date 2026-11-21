import "server-only";
import { redirect } from "next/navigation";
import { prisma } from "../prisma";
import { createSupabaseServerClient } from "../supabase/server";
import { dashboardPathForRole } from "./validation";

export async function getAuthenticatedProfile() {
  const { supabase } = await createSupabaseServerClient({
    readOnlyCookies: true,
  });
  const { data, error } = await supabase.auth.getUser();

  if (error && error.name !== "AuthSessionMissingError") {
    throw new Error("Sesi Supabase tidak dapat diverifikasi.", { cause: error });
  }

  if (!data.user) return null;

  const profile = await prisma.profile.findUnique({
    where: { authUserId: data.user.id },
    select: {
      id: true,
      authUserId: true,
      fullName: true,
      email: true,
      role: true,
      status: true,
    },
  });

  return profile ? { user: data.user, profile } : null;
}

export async function requireDashboardSession() {
  const authenticated = await getAuthenticatedProfile();

  if (!authenticated) redirect("/login?error=profile");
  if (authenticated.profile.status !== "ACTIVE") {
    redirect("/login?error=inactive");
  }

  return authenticated;
}

export async function requireDashboardRole(requiredRole) {
  const authenticated = await requireDashboardSession();

  if (authenticated.profile.role !== requiredRole) {
    redirect(dashboardPathForRole(authenticated.profile.role) ?? "/login");
  }

  return authenticated;
}
