import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { TIME_ZONE_LABEL } from "@/lib/time";

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-background/75 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:px-5 xl:max-w-7xl">
        <Logo />
        <Link
          href="/signin"
          className="inline-flex h-10 shrink-0 items-center rounded-full px-3.5 text-sm font-medium transition hover:bg-foreground hover:text-background sm:px-4"
        >
          Log in
        </Link>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="mt-auto border-t border-line/80">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:px-5 xl:max-w-7xl">
        <p className="text-sm text-muted">{TIME_ZONE_LABEL}</p>
        <nav aria-label="Account" className="flex items-center gap-5 text-sm font-medium">
          <Link href="/signin" className="transition hover:text-accent">
            Log in
          </Link>
          <Link href="/signup" className="transition hover:text-accent">
            Create an account
          </Link>
        </nav>
      </div>
    </footer>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full flex-1 flex-col">
      <PublicHeader />
      {children}
      <PublicFooter />
    </div>
  );
}
