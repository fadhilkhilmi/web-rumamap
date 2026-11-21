import Image from "next/image";
import Link from "next/link";

export default function AuthLayout({ children, page }) {
  const isRegister = page === "register";

  return (
    <main className="grid min-h-screen w-full min-w-0 bg-[#F8FAF9] lg:grid-cols-2">
      <section
        aria-label="RumaMap"
        className="relative order-1 h-[190px] min-w-0 overflow-hidden bg-[#153D35] sm:h-[240px] lg:order-2 lg:h-screen"
      >
        <Image
          src="/images/rumah-utama.jpg"
          alt="Rumah modern dengan halaman hijau"
          fill
          priority
          sizes="(max-width: 1023px) 100vw, 50vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#102f29]/90 via-[#153D35]/25 to-[#153D35]/10" />
        <Link
          className="absolute left-6 top-5 z-10 inline-flex items-center gap-2 text-lg font-semibold tracking-tight text-white sm:left-8 sm:top-7 lg:left-10 lg:top-9"
          href="/"
          aria-label="RumaMap, kembali ke beranda"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-5 w-5">
              <path d="m3.5 10 8.5-7 8.5 7v9.5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V10Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M9 20.5v-7h6v7M2.5 10.5 12 3l9.5 7.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          RumaMap
        </Link>
        <div className="absolute inset-x-6 bottom-5 z-10 max-w-xl text-white sm:inset-x-8 sm:bottom-7 lg:inset-x-12 lg:bottom-12">
          <p className="mb-2 hidden text-xs font-semibold uppercase tracking-[0.2em] text-[#B7E4C7] lg:block">
            {isRegister ? "Mulai perjalanan baru" : "Temukan tempat untuk pulang"}
          </p>
          <h2 className="max-w-lg text-xl font-semibold leading-tight tracking-tight sm:text-2xl lg:text-4xl">
            {isRegister
              ? "Hunian yang tepat dimulai dari pilihan yang lebih yakin."
              : "Kenali lokasi. Temukan hunian yang terasa tepat."}
          </h2>
          <p className="mt-3 hidden max-w-md text-sm leading-6 text-white/80 lg:block">
            Jelajahi informasi properti dan lingkungan sekitarnya dalam satu
            pengalaman yang lebih mudah.
          </p>
        </div>
      </section>

      <section className="order-2 flex min-h-[calc(100vh-190px)] min-w-0 flex-col px-5 pb-8 pt-8 sm:min-h-[calc(100vh-240px)] sm:px-8 lg:order-1 lg:min-h-screen lg:px-12 lg:py-10 xl:px-20">
        <div className="mx-auto flex w-full min-w-0 max-w-[440px] flex-1 flex-col justify-center py-4">
          {children}
        </div>
        <p className="mx-auto mt-6 w-full max-w-[440px] text-center text-xs leading-5 text-slate-500">
          Akun dikelola oleh Supabase. Data properti di RumaMap masih berupa demonstrasi.
        </p>
      </section>
    </main>
  );
}
