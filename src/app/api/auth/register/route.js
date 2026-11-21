import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { isSameOriginRequest } from "../../../../lib/auth/request";
import { validateRegistrationInput } from "../../../../lib/auth/validation";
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
  if (error.code === "user_already_exists" || error.code === "email_exists") {
    return "Email sudah terdaftar. Silakan masuk atau gunakan email lain.";
  }
  if (error.code === "over_email_send_rate_limit") {
    return "Terlalu banyak permintaan email. Coba lagi beberapa saat.";
  }
  if (error.code === "weak_password") {
    return "Password belum memenuhi kebijakan keamanan.";
  }
  return "Pendaftaran belum berhasil. Periksa data dan coba lagi.";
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

  const { errors, values } = validateRegistrationInput(input);
  if (Object.keys(errors).length) {
    return jsonResponse(
      {
        error: "Periksa kembali data pendaftaran.",
        errors,
      },
      400,
    );
  }

  try {
    const existingProfile = await prisma.profile.findUnique({
      where: { email: values.email },
      select: { id: true },
    });

    if (existingProfile) {
      return jsonResponse(
        { error: "Email sudah terdaftar. Silakan masuk atau gunakan email lain." },
        409,
      );
    }

    const { supabase, getResponseHeaders } =
      await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: {
          full_name: values.name,
          phone: values.phone,
        },
        emailRedirectTo: new URL("/auth/callback", request.url).toString(),
      },
    });

    if (error) {
      return jsonResponse(
        { error: authErrorMessage(error) },
        error.status === 429 ? 429 : 400,
        getResponseHeaders(),
      );
    }

    if (!data.user || data.user.identities?.length === 0) {
      return jsonResponse(
        { error: "Email sudah terdaftar. Silakan masuk atau gunakan email lain." },
        409,
        getResponseHeaders(),
      );
    }

    try {
      await prisma.profile.create({
        data: {
          authUserId: data.user.id,
          fullName: values.name,
          email: values.email,
          phone: values.phone,
          role: values.role,
          status: "ACTIVE",
        },
      });
    } catch (error) {
      const { error: signOutError } = await supabase.auth.signOut({
        scope: "local",
      });
      console.error("Supabase user profile provisioning failed.", {
        code: error.code ?? error.name ?? "unknown",
        signOutCode: signOutError?.code,
      });
      return jsonResponse(
        {
          error:
            "Akun autentikasi telah dibuat, tetapi profil belum berhasil disiapkan. Hubungi dukungan sebelum mencoba mendaftar ulang.",
        },
        503,
        getResponseHeaders(),
      );
    }

    return jsonResponse(
      {
        role: values.role,
        requiresEmailConfirmation: !data.session,
      },
      201,
      getResponseHeaders(),
    );
  } catch (error) {
    console.error("Supabase registration request failed.", {
      code: error.code ?? error.name ?? "unknown",
    });
    return jsonResponse(
      {
        error:
          "Layanan pendaftaran sedang tidak tersedia. Silakan coba beberapa saat lagi.",
      },
      503,
    );
  }
}
