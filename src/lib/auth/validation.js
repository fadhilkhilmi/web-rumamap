const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[\d\s()-]+$/;
const PUBLIC_ROLES = new Set(["BUYER", "SELLER"]);

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function stringValue(value) {
  return typeof value === "string" ? value : "";
}

export function validateLoginInput(input) {
  const errors = {};
  const email = stringValue(input?.email).trim();
  const password = stringValue(input?.password);

  if (!email) errors.email = "Email wajib diisi.";
  else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Masukkan alamat email dengan format yang benar.";
  }

  if (!password) errors.password = "Password wajib diisi.";

  return { errors, email: email.toLowerCase(), password };
}

export function validateRegistrationInput(input) {
  const errors = {};
  const name = stringValue(input?.name).trim();
  const email = stringValue(input?.email).trim().toLowerCase();
  const phone = stringValue(input?.phone).trim();
  const password = stringValue(input?.password);
  const role = stringValue(input?.role).toUpperCase();
  const phoneDigits = phone.replace(/\D/g, "");

  if (!isRecord(input)) {
    return {
      errors: { form: "Data pendaftaran tidak valid." },
      values: null,
    };
  }

  if (!name) errors.name = "Nama lengkap wajib diisi.";
  else if (name.length > 160) errors.name = "Nama maksimal 160 karakter.";

  if (!email) errors.email = "Email wajib diisi.";
  else if (email.length > 320 || !EMAIL_PATTERN.test(email)) {
    errors.email = "Masukkan alamat email dengan format yang benar.";
  }

  if (!phone) errors.phone = "Nomor HP wajib diisi.";
  else if (
    !PHONE_PATTERN.test(phone) ||
    phoneDigits.length < 9 ||
    phoneDigits.length > 15
  ) {
    errors.phone = "Masukkan nomor HP yang valid (9–15 digit).";
  }

  if (!password) errors.password = "Password wajib diisi.";
  else if (password.length < 8 || password.length > 128) {
    errors.password = "Password harus terdiri dari 8 sampai 128 karakter.";
  }

  if (!PUBLIC_ROLES.has(role)) {
    errors.role = "Pilih peran Pembeli atau Penjual/Agen.";
  }

  if (input.termsAccepted !== true) {
    errors.termsAccepted = "Persetujuan syarat dan ketentuan wajib dicentang.";
  }

  return {
    errors,
    values: { name, email, phone, password, role },
  };
}

export function dashboardPathForRole(role) {
  const paths = {
    BUYER: "/dashboard/buyer",
    SELLER: "/dashboard/seller",
    ADMIN: "/dashboard/admin",
  };

  return paths[role] ?? null;
}
