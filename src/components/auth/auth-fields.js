"use client";

import { useState } from "react";

export function AuthInput({ id, label, error, className = "", ...inputProps }) {
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-[#334155]"
      >
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        className={`h-12 w-full rounded-xl border bg-white px-4 text-sm text-[#334155] outline-none transition placeholder:text-slate-400 focus:border-[#438269] focus:ring-4 focus:ring-[#B7E4C7]/45 ${
          error ? "border-red-400" : "border-slate-200"
        }`}
        {...inputProps}
      />
      {error && (
        <p className="mt-1.5 text-xs leading-5 text-red-700" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

export function PasswordInput({
  id,
  label,
  error,
  className = "",
  ...inputProps
}) {
  const [visible, setVisible] = useState(false);
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-[#334155]"
      >
        {label}
      </label>
      <div
        className={`flex h-12 items-center rounded-xl border bg-white transition focus-within:border-[#438269] focus-within:ring-4 focus-within:ring-[#B7E4C7]/45 ${
          error ? "border-red-400" : "border-slate-200"
        }`}
      >
        <input
          id={id}
          type={visible ? "text" : "password"}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          className="h-full min-w-0 flex-1 rounded-l-xl bg-transparent px-4 text-sm text-[#334155] outline-none placeholder:text-slate-400"
          {...inputProps}
        />
        <button
          type="button"
          className="mr-1 rounded-lg px-3 py-2 text-xs font-semibold text-[#527267] hover:bg-[#F1F7F3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#438269]"
          aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? "Sembunyikan" : "Tampilkan"}
        </button>
      </div>
      {error && (
        <p className="mt-1.5 text-xs leading-5 text-red-700" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

export function AuthButton({ children, loading, disabled, ...buttonProps }) {
  return (
    <button
      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#153D35] px-5 text-sm font-semibold !text-white shadow-[0_8px_20px_-12px_rgba(21,61,53,0.7)] transition hover:bg-[#204F45] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#438269] disabled:cursor-not-allowed disabled:!text-white disabled:opacity-100"
      {...buttonProps}
      disabled={loading || disabled}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
        />
      )}
      {loading ? "Memeriksa formulir..." : children}
    </button>
  );
}

export function AuthNotice({ children, tone = "info" }) {
  const toneClasses =
    tone === "success"
      ? "border-[#b7e4c7] bg-[#eff8f1] text-[#24543e]"
      : "border-[#d7e5df] bg-[#f2f7f4] text-[#405a50]";

  return (
    <p
      className={`rounded-xl border px-4 py-3 text-sm leading-6 ${toneClasses}`}
      role="status"
      aria-live="polite"
    >
      {children}
    </p>
  );
}

export function AuthErrorSummary({ children }) {
  if (!children) return null;

  return (
    <p
      className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
      role="alert"
      aria-live="assertive"
    >
      {children}
    </p>
  );
}
