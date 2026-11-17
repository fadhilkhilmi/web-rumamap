"use client";

import Link from "next/link";
import { useState } from "react";
import AuthLayout from "./auth-layout";
import {
  AuthButton,
  AuthErrorSummary,
  AuthInput,
  AuthNotice,
  PasswordInput,
} from "./auth-fields";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginForm() {
  const [values, setValues] = useState({ email: "", password: "", remember: false });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  function updateValue(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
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
    const nextErrors = validate();
    setErrors(nextErrors);
    const firstInvalidField = Object.keys(nextErrors)[0];

    if (firstInvalidField) {
      document.getElementById(firstInvalidField)?.focus();
      return;
    }

    setLoading(true);
    await new Promise((resolve) => window.setTimeout(resolve, 300));
    setLoading(false);
    setNotice(
      "Validasi formulir berhasil. Layanan autentikasi belum terhubung; Anda belum masuk.",
    );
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
          {Object.keys(errors).length
            ? "Periksa kembali data yang ditandai."
            : ""}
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
            onClick={() =>
              setNotice(
                "Reset password belum tersedia karena layanan autentikasi belum terhubung.",
              )
            }
          >
            Lupa Password?
          </button>
        </div>

        {notice && <AuthNotice>{notice}</AuthNotice>}
        <AuthButton type="submit" loading={loading}>
          Masuk
        </AuthButton>
      </form>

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
