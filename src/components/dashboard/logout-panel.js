"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "../icon";
import { useDashboard } from "./dashboard-context";
import ConfirmModal from "./confirm-modal";
import { DemoNotice, PageHeading } from "./dashboard-primitives";

export default function LogoutPanel() {
  const router = useRouter();
  const { onNavigate } = useDashboard();
  const [dialogOpen, setDialogOpen] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignOut() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "Sesi belum berhasil diakhiri.");
      }
      router.replace("/login");
      router.refresh();
    } catch (signOutError) {
      setError(
        signOutError instanceof Error
          ? signOutError.message
          : "Terjadi kesalahan saat keluar. Silakan coba lagi.",
      );
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="Sesi demonstrasi"
        title="Keluar dari dashboard?"
        description="Anda akan keluar dari sesi akun Supabase."
        actions={
          <button
            className="dashboard-button dashboard-button-secondary"
            type="button"
            onClick={() => onNavigate("overview")}
          >
            <Icon name="chevron-left" size={15} /> Kembali ke ringkasan
          </button>
        }
      />
      {error && (
        <p
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}
      <DemoNotice>Data dashboard selain akun masih menggunakan data demonstrasi.</DemoNotice>
      <ConfirmModal
        open={dialogOpen}
        title="Keluar dari akun?"
        description="Sesi login Supabase pada perangkat ini akan diakhiri."
        confirmLabel={loading ? "Sedang keluar..." : "Keluar"}
        cancelLabel="Kembali ke ringkasan"
        tone="success"
        confirmDisabled={loading}
        onCancel={() => {
          setDialogOpen(false);
          onNavigate("overview");
        }}
        onConfirm={handleSignOut}
      />
    </>
  );
}
