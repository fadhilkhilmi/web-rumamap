"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AuthLayout from "./auth-layout";
import { dashboardPathForRole } from "../../lib/auth/validation";
import {
  AuthButton,
  AuthErrorSummary,
  AuthInput,
  AuthNotice,
  PasswordInput,
} from "./auth-fields";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginForm({ initialNotice = "" }) {
  const router = useRouter();
  const [values, setValues] = useState({ email: "", password: "", remember: false });
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState("");
  const [notice, setNotice] = useState(initialNotice);
  const [loading, setLoading] = useState(false);

  function updateValue(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setAuthError("");
    setNotice("");
  }

  function validate() {
    const nextErrors = {};
    const email = values.email.trim();

    if (!email) nextErrors.email = "Email wajib diisi.";
    else if (!EMAIL_PATTERN.test(email)) {
      nextErrors.email = "Masukkan alamat email dengan format yang benar.";
    }

    if (!values.password) nextErrors.password = "Password wajib diisi.";
    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setNotice("");
    setAuthError("");
    const nextErrors = validate();
    setErrors(nextErrors);
    const firstInvalidField = Object.keys(nextErrors)[0];

    if (firstInvalidField) {
      document.getElementById(firstInvalidField)?.focus();
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: values.email.trim(),
          password: values.password,
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        setErrors(result.errors ?? {});
        throw new Error(result.error ?? "Email atau password salah.");
      }

      const destination = dashboardPathForRole(result.role);
      if (!destination) {
        throw new Error("Peran akun tidak valid. Hubungi dukungan RumaMap.");
      }

      router.replace(destination);
      router.refresh();
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat masuk. Silakan coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout page="login">
      <div className="mb-8">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-xs font-medium text-slate-500 transition hover:text-[#153D35] lg:hidden"
        >
          <span aria-hidden="true">←</span> Kembali ke beranda
        </Link>
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#438269]">
          Selamat datang kembali
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-[#153D35] sm:text-[2.1rem]">
          Masuk ke RumaMap
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          Masuk untuk melanjutkan perjalanan menemukan hunian Anda.
        </p>
      </div>

      <form className="space-y-5" noValidate onSubmit={handleSubmit}>
        <AuthErrorSummary>
          {authError ||
            (Object.keys(errors).length
              ? "Periksa kembali data yang ditandai."
              : "")}
        </AuthErrorSummary>
        <AuthInput
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="nama@email.com"
          value={values.email}
          error={errors.email}
          onChange={(event) => updateValue("email", event.target.value)}
        />
        <PasswordInput
          id="password"
          name="password"
          label="Password"
          autoComplete="current-password"
          placeholder="Masukkan password"
          value={values.password}
          error={errors.password}
          onChange={(event) => updateValue("password", event.target.value)}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-600">
            <input
              className="h-4 w-4 accent-[#153D35]"
              type="checkbox"
              name="remember"
              checked={values.remember}
              onChange={(event) => updateValue("remember", event.target.checked)}
            />
            Ingat Saya
          </label>
          <button
            className="text-sm font-semibold text-[#28634d] underline-offset-4 hover:underline"
            type="button"
            onClick={() => setNotice("Fitur reset password belum tersedia.")}
          >
            Lupa Password?
          </button>
        </div>

        {notice && <AuthNotice>{notice}</AuthNotice>}
        <AuthButton type="submit" loading={loading}>
          Masuk
        </AuthButton>
      </form>

      <section
        aria-labelledby="role-access-heading"
        className="mt-7 rounded-2xl border border-[#dce9e2] bg-white p-4 sm:p-5"
      >
        <div className="mb-3">
          <h2
            id="role-access-heading"
            className="text-sm font-semibold text-[#153D35]"
          >
            Panduan Akses Berdasarkan Role
          </h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Pilih jalur akses sesuai peran akun RumaMap Anda.
          </p>
        </div>

        <div className="space-y-2.5">
          <article className="rounded-xl bg-[#F5F8F6] px-3.5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold tracking-wide text-[#153D35]">
                ADMIN
              </h3>
              <Link
                href="/dashboard/admin"
                className="text-xs font-semibold text-[#28634d] underline-offset-4 hover:underline"
              >
                /dashboard/admin
              </Link>
            </div>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Akun disediakan oleh pengelola sistem. Masuk menggunakan email
              dan password admin.
            </p>
          </article>

          <article className="rounded-xl bg-[#F5F8F6] px-3.5 py-3">
            <h3 className="text-xs font-bold tracking-wide text-[#153D35]">
              BUYER
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Masuk melalui{" "}
              <Link
                href="/login"
                className="font-semibold text-[#28634d] underline-offset-4 hover:underline"
              >
                /login
              </Link>
              , daftar melalui{" "}
              <Link
                href="/register"
                className="font-semibold text-[#28634d] underline-offset-4 hover:underline"
              >
                /register
              </Link>
              , lalu diarahkan ke{" "}
              <span className="font-medium text-[#334155]">
                /dashboard/buyer
              </span>
              .
            </p>
          </article>

          <article className="rounded-xl bg-[#F5F8F6] px-3.5 py-3">
            <h3 className="text-xs font-bold tracking-wide text-[#153D35]">
              SELLER
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Masuk melalui{" "}
              <Link
                href="/login"
                className="font-semibold text-[#28634d] underline-offset-4 hover:underline"
              >
                /login
              </Link>
              , daftar melalui{" "}
              <Link
                href="/register"
                className="font-semibold text-[#28634d] underline-offset-4 hover:underline"
              >
                /register
              </Link>
              , lalu diarahkan ke{" "}
              <span className="font-medium text-[#334155]">
                /dashboard/seller
              </span>
              .
            </p>
          </article>
        </div>
      </section>

      <p className="mt-7 text-center text-sm text-slate-600">
        Belum memiliki akun?{" "}
        <Link
          href="/register"
          className="font-semibold text-[#28634d] underline-offset-4 hover:underline"
        >
          Daftar sekarang
        </Link>
      </p>
    </AuthLayout>
  );
}
