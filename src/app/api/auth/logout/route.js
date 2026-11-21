import { NextResponse } from "next/server";
import { isSameOriginRequest } from "../../../../lib/auth/request";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export async function POST(request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Permintaan tidak valid." },
      { status: 403 },
    );
  }

  try {
    const { supabase, getResponseHeaders } =
      await createSupabaseServerClient();
    const { error } = await supabase.auth.signOut({ scope: "local" });

    if (error) {
      console.error("Supabase sign-out failed.", {
        code: error.code ?? "unknown",
      });
      return NextResponse.json(
        { error: "Sesi belum berhasil diakhiri. Silakan coba lagi." },
        {
          status: 503,
          headers: {
            ...getResponseHeaders(),
            "Cache-Control": "private, no-store",
          },
        },
      );
    }

    return NextResponse.json(
      { success: true },
      {
        headers: {
          ...getResponseHeaders(),
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch (error) {
    console.error("Supabase logout request failed.", {
      code: error.code ?? error.name ?? "unknown",
    });
    return NextResponse.json(
      { error: "Layanan keluar sedang tidak tersedia. Silakan coba lagi." },
      { status: 503 },
    );
  }
}
