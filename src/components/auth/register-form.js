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
const PHONE_PATTERN = /^\+?[\d\s()-]+$/;

const initialValues = {
  name: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  role: "buyer",
  termsAccepted: false,
};

function validate(values) {
  const errors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const phoneDigits = values.phone.replace(/\D/g, "");

  if (!name) errors.name = "Nama lengkap wajib diisi.";
  if (!email) errors.email = "Email wajib diisi.";
  else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Masukkan alamat email dengan format yang benar.";
  }

  if (!values.phone.trim()) errors.phone = "Nomor HP wajib diisi.";
  else if (
    !PHONE_PATTERN.test(values.phone.trim()) ||
    phoneDigits.length < 9 ||
    phoneDigits.length > 15
  ) {
    errors.phone = "Masukkan nomor HP yang valid (9–15 digit).";
  }

  if (!values.password) errors.password = "Password wajib diisi.";
  else if (values.password.length < 8) {
    errors.password = "Password harus terdiri dari minimal 8 karakter.";
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Konfirmasi password wajib diisi.";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Konfirmasi password belum sama.";
  }

  if (!["buyer", "seller"].includes(values.role)) {
    errors.role = "Pilih peran akun.";
  }
  if (!values.termsAccepted) {
    errors.termsAccepted = "Persetujuan syarat dan ketentuan wajib dicentang.";
  }

  return errors;
}

export default function RegisterForm() {
  const router = useRouter();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  function updateValue(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setAuthError("");
    setNotice("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setNotice("");
    setAuthError("");
    const nextErrors = validate(values);
    setErrors(nextErrors);
    const firstInvalidField = Object.keys(nextErrors)[0];

    if (firstInvalidField) {
      document
        .getElementById(firstInvalidField === "role" ? "buyer" : firstInvalidField)
        ?.focus();
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          phone: values.phone,
          password: values.password,
          role: values.role,
          termsAccepted: values.termsAccepted,
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        setErrors(result.errors ?? {});
        throw new Error(result.error ?? "Pendaftaran belum berhasil.");
      }

      if (result.requiresEmailConfirmation) {
        setNotice(
          "Akun berhasil dibuat. Silakan cek email untuk mengonfirmasi alamat email sebelum masuk.",
        );
      } else {
        const destination = dashboardPathForRole(result.role);
        if (!destination) {
          throw new Error("Peran akun tidak valid. Hubungi dukungan RumaMap.");
        }
        router.replace(destination);
        router.refresh();
      }
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat membuat akun. Silakan coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout page="register">
      <div className="mb-6">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-slate-500 transition hover:text-[#153D35] lg:hidden"
        >
          <span aria-hidden="true">←</span> Kembali ke beranda
        </Link>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#438269]">
          Buat akun RumaMap
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-[#153D35] sm:text-[2.1rem]">
          Temukan hunian dengan lebih yakin
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Daftarkan diri untuk memulai pengalaman properti yang lebih mudah.
        </p>
      </div>

      <form className="space-y-4" noValidate onSubmit={handleSubmit}>
        <AuthErrorSummary>
          {authError ||
            (Object.keys(errors).length
              ? "Periksa kembali data yang ditandai."
              : "")}
        </AuthErrorSummary>
        <AuthInput
          id="name"
          name="name"
          label="Nama lengkap"
          type="text"
          autoComplete="name"
          placeholder="Nama sesuai identitas"
          value={values.name}
          error={errors.name}
          onChange={(event) => updateValue("name", event.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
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
          <AuthInput
            id="phone"
            name="phone"
            label="Nomor HP"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+62 812 3456 7890"
            value={values.phone}
            error={errors.phone}
            onChange={(event) => updateValue("phone", event.target.value)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordInput
            id="password"
            name="password"
            label="Password"
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            value={values.password}
            error={errors.password}
            onChange={(event) => updateValue("password", event.target.value)}
          />
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            label="Konfirmasi password"
            autoComplete="new-password"
            placeholder="Ulangi password"
            value={values.confirmPassword}
            error={errors.confirmPassword}
            onChange={(event) =>
              updateValue("confirmPassword", event.target.value)
            }
          />
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-[#334155]">
            Saya mendaftar sebagai
          </legend>
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: "buyer", label: "Pembeli", description: "Mencari hunian" },
              {
                value: "seller",
                label: "Penjual / Agen",
                description: "Menawarkan properti",
              },
            ].map((option) => (
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                  values.role === option.value
                    ? "border-[#438269] bg-[#F0F7F2] ring-2 ring-[#B7E4C7]/60"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
                key={option.value}
              >
                <input
                  className="mt-1 h-4 w-4 accent-[#153D35]"
                  id={option.value}
                  type="radio"
                  name="role"
                  value={option.value}
                  checked={values.role === option.value}
                  onChange={(event) => updateValue("role", event.target.value)}
                  aria-describedby={errors.role ? "role-error" : undefined}
                />
                <span>
                  <span className="block text-sm font-semibold text-[#334155]">
                    {option.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    {option.description}
                  </span>
                </span>
              </label>
            ))}
          </div>
          {errors.role && (
            <p className="mt-1.5 text-xs text-red-700" id="role-error">
              {errors.role}
            </p>
          )}
        </fieldset>

        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-5 text-slate-600">
            <input
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#153D35]"
              id="termsAccepted"
              name="termsAccepted"
              type="checkbox"
              checked={values.termsAccepted}
              aria-invalid={Boolean(errors.termsAccepted)}
              aria-describedby={
                errors.termsAccepted ? "termsAccepted-error" : undefined
              }
              onChange={(event) =>
                updateValue("termsAccepted", event.target.checked)
              }
            />
            <span>
              Saya menyetujui{" "}
              <span className="font-semibold text-[#28634d]">
                syarat dan ketentuan
              </span>{" "}
              penggunaan RumaMap.
            </span>
          </label>
          {errors.termsAccepted && (
            <p className="mt-1.5 text-xs text-red-700" id="termsAccepted-error">
              {errors.termsAccepted}
            </p>
          )}
        </div>

        {notice && <AuthNotice tone="success">{notice}</AuthNotice>}
        <AuthButton type="submit" loading={loading}>
          Daftar
        </AuthButton>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Sudah memiliki akun?{" "}
        <Link
          href="/login"
          className="font-semibold text-[#28634d] underline-offset-4 hover:underline"
        >
          Masuk
        </Link>
      </p>
    </AuthLayout>
  );
}
