import LoginForm from "../../components/auth/login-form";

const AUTH_NOTICES = {
  confirmation:
    "Tautan konfirmasi tidak valid atau sudah kedaluwarsa. Coba daftar ulang atau minta tautan baru.",
  profile: "Profil akun belum tersedia. Hubungi dukungan RumaMap.",
  inactive: "Akun Anda belum aktif. Hubungi administrator.",
};

export default async function LoginPage({ searchParams }) {
  const { error } = await searchParams;
  const initialNotice =
    typeof error === "string" ? AUTH_NOTICES[error] ?? "" : "";

  return <LoginForm initialNotice={initialNotice} />;
}
