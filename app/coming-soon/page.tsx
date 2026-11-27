import Link from "next/link";

export const metadata = {
  title: "Coming Soon",
};

export default function ComingSoonPage() {
  return (
    <main className="relative flex h-dvh items-center justify-center overflow-hidden bg-[#141027] px-5 font-[family-name:var(--font-jakarta)] text-white">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-24 left-1/4 h-80 w-80 rounded-full bg-[#6d4dff]/50 blur-3xl" />
        <div className="absolute right-[-4rem] bottom-[-3rem] h-96 w-96 rounded-full bg-[#b07cff]/40 blur-3xl" />
        <div className="absolute top-1/3 left-[-3rem] h-56 w-56 rounded-full bg-[#3dcb8a]/20 blur-3xl" />
      </div>
      <div className="relative flex w-full max-w-xl flex-col items-center gap-4 text-center sm:gap-6">
        <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[12px] font-bold tracking-[0.18em] text-white/80 uppercase">
          <span className="h-2 w-2 rounded-full bg-[#3dcb8a]" />
          Niko
        </p>
        <h1 className="font-[family-name:var(--font-fraunces)] text-[2.8rem] leading-[0.95] tracking-[-0.04em] sm:text-[4.5rem]">
          Coming Soon
        </h1>
        <p className="max-w-md text-[14px] leading-6 text-white/75 sm:text-[16px] sm:leading-7">
          This meeting view is being finished. You can return to your dashboard and keep the rest of Niko moving.
        </p>
        <div className="grid h-20 w-20 place-items-center rounded-[24px] bg-white/10 shadow-[0_20px_60px_rgba(109,77,255,0.35)] sm:h-28 sm:w-28 sm:rounded-[28px]">
          <ClockMark />
        </div>
        <Link href="/dashboard" className="inline-flex h-12 items-center rounded-full bg-white px-5 text-[14px] font-bold text-[#1c1733]">
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}

function ClockMark() {
  return (
    <svg viewBox="0 0 64 64" className="h-10 w-10 sm:h-14 sm:w-14" aria-hidden="true">
      <circle cx="32" cy="32" r="22" fill="none" stroke="#ffffff" strokeWidth="3" />
      <path d="M32 18v15l10 6" fill="none" stroke="#d8c7ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
