import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig, getSupabaseCookieOptions } from "./config";

export async function createSupabaseServerClient({ readOnlyCookies = false } = {}) {
  const cookieStore = await cookies();
  const { url, key } = getSupabaseConfig();
  let responseHeaders = {};

  const supabase = createServerClient(url, key, {
    cookieOptions: getSupabaseCookieOptions(),
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet, headers = {}) {
        responseHeaders = { ...responseHeaders, ...headers };
        if (readOnlyCookies) return;

        for (const { name, value, options } of cookiesToSet) {
          cookieStore.set(name, value, {
            ...options,
            ...getSupabaseCookieOptions(),
          });
        }
      },
    },
  });

  return {
    supabase,
    getResponseHeaders: () => responseHeaders,
  };
}
