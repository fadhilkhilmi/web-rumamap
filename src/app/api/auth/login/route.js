import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { isSameOriginRequest } from "../../../../lib/auth/request";
import { validateLoginInput } from "../../../../lib/auth/validation";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

function jsonResponse(body, status, headers = {}) {
  return NextResponse.json(body, {
    status,
    headers: {
      ...headers,
      "Cache-Control": "private, no-store",
    },
  });
}

function authErrorMessage(error) {
  if (error.code === "email_not_confirmed") {
    return "Konfirmasi email Anda sebelum masuk.";
  }
  if (
    error.code === "invalid_credentials" ||
    error.code === "invalid_login_credentials"
  ) {
    return "Email atau password salah.";
  }
  if (error.status === 429) return "Terlalu banyak percobaan. Coba lagi nanti.";
  return "Tidak dapat masuk. Periksa email dan password Anda.";
}

export async function POST(request) {
  if (!isSameOriginRequest(request)) {
    return jsonResponse({ error: "Permintaan tidak valid." }, 403);
  }

  let input;
  try {
    input = await request.json();
  } catch {
    return jsonResponse({ error: "Format permintaan tidak valid." }, 400);
  }

  const { errors, email, password } = validateLoginInput(input);
  if (Object.keys(errors).length) {
    return jsonResponse(
      { error: "Periksa kembali data masuk.", errors },
      400,
    );
  }

  try {
    const { supabase, getResponseHeaders } =
      await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return jsonResponse(
        { error: authErrorMessage(error) },
        error.status === 429 ? 429 : 401,
        getResponseHeaders(),
      );
    }

    const profile = await prisma.profile.findUnique({
      where: { authUserId: data.user.id },
      select: { role: true, status: true },
    });

    if (!profile || profile.status !== "ACTIVE") {
      const { error: signOutError } = await supabase.auth.signOut({
        scope: "local",
      });
      if (signOutError) {
        console.error("Rejected login session cleanup failed.", {
          code: signOutError.code ?? "unknown",
        });
      }

      return jsonResponse(
        {
          error: profile
            ? "Akun Anda belum aktif. Hubungi administrator."
            : "Profil akun belum tersedia. Hubungi dukungan.",
        },
        403,
        getResponseHeaders(),
      );
    }

    return jsonResponse(
      { role: profile.role },
      200,
      getResponseHeaders(),
    );
  } catch (error) {
    console.error("Supabase login request failed.", {
      code: error.code ?? error.name ?? "unknown",
    });
    return jsonResponse(
      { error: "Layanan masuk sedang tidak tersedia. Silakan coba lagi." },
      503,
    );
  }
}
