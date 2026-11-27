"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { CreateMeetingScreen } from "@/components/create-meeting-screen";
import { DashboardScreen } from "@/components/dashboard-screen";
import { HelpScreen } from "@/components/help-screen";
import { MyMeetingsScreen } from "@/components/my-meetings-screen";
import { SettingsScreen } from "@/components/settings-screen";
import type { DashBundle } from "@/lib/dashboard-types";
import { readWorkspace, rememberWorkspace } from "@/components/workspace-cache";
import { zonedParts } from "@/lib/time";

function inDashboard(path: string) {
  return path === "/meetings" || path.startsWith("/dashboard");
}

export function WorkspaceFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [cover, setCover] = useState<string | null>(null);
  const path = cover ?? pathname;
  const shelled = inDashboard(path);
  const stayRef = useRef("/dashboard");
  const [data, setData] = useState<DashBundle | null>(readWorkspace);
  const view = readWorkspace() ?? data;
  const [origin, setOrigin] = useState("");
  const [mailed, setMailed] = useState(false);

  useEffect(() => {
    function onOpen(event: Event) {
      const next = (event as CustomEvent<string>).detail || "/dashboard";
      const target = new URL(next, window.location.origin);
      setData(readWorkspace());
      setCover(target.pathname);
      queueMicrotask(() => {
        router.prefetch(target.pathname);
        router.replace(`${target.pathname}${target.search}${target.hash}`);
      });
    }
    function onClear() {
      setData(null);
      setCover(null);
    }
    window.addEventListener("niko-workspace-open", onOpen);
    window.addEventListener("niko-workspace-clear", onClear);
    return () => {
      window.removeEventListener("niko-workspace-open", onOpen);
      window.removeEventListener("niko-workspace-clear", onClear);
    };
  }, [router]);

  useEffect(() => {
    if (!cover) return;
    if (pathname === cover || pathname.startsWith(`${cover}/`)) setCover(null);
  }, [pathname, cover]);

  useEffect(() => {
    if (!inDashboard(pathname)) return;
    stayRef.current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    window.sessionStorage.setItem("niko-stay", "1");
  }, [pathname]);

  useEffect(() => {
    function onPop() {
      if (window.sessionStorage.getItem("niko-stay") !== "1") return;
      if (inDashboard(window.location.pathname)) return;
      const stay = stayRef.current || "/dashboard";
      window.history.pushState(window.history.state, "", stay);
      router.replace(stay);
    }
    window.addEventListener("popstate", onPop, true);
    return () => window.removeEventListener("popstate", onPop, true);
  }, [router]);

  useEffect(() => {
    if (!shelled) return;
    setOrigin(window.location.origin);
    setMailed(new URLSearchParams(window.location.search).get("mailed") === "1");
    let cancel = false;
    fetch("/api/workspace")
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as (DashBundle & { redirect?: string }) | null;
        if (payload?.redirect) {
          window.location.assign(payload.redirect);
          return;
        }
        if (!response.ok || !payload?.profile || cancel) return;
        rememberWorkspace(payload);
        setData(payload);
      })
      .catch(() => undefined);
    return () => {
      cancel = true;
    };
  }, [shelled, pathname]);

  if (!shelled) return children;

  return (
    <AppShell name={view?.profile.name ?? ""} email={view?.profile.email ?? ""} meetings={view?.meetings ?? []}>
      {view ? <WorkspaceBody pathname={path} data={view} origin={origin} mailed={mailed} /> : null}
    </AppShell>
  );
}

function WorkspaceBody({
  pathname,
  data,
  origin,
  mailed,
}: {
  pathname: string;
  data: DashBundle;
  origin: string;
  mailed: boolean;
}) {
  if (pathname.startsWith("/dashboard/meetings")) {
    return <MyMeetingsScreen name={data.profile.name} meetings={data.meetings} origin={origin} />;
  }
  if (pathname.startsWith("/dashboard/settings")) return <SettingsScreen profile={data.profile} />;
  if (pathname.startsWith("/dashboard/help")) return <HelpScreen name={data.profile.name} />;
  if (pathname === "/meetings") return <CreateMeetingScreen defaultDate={tomorrowKey()} />;
  return (
    <DashboardScreen
      name={data.profile.name}
      upcoming={data.upcoming}
      past={data.past}
      stats={data.stats}
      next={data.next}
      weekCount={data.weekCount}
      mailed={mailed}
    />
  );
}

function tomorrowKey() {
  const soon = zonedParts(new Date(Date.now() + 24 * 60 * 60 * 1000));
  return `${soon.year}-${String(soon.month).padStart(2, "0")}-${String(soon.day).padStart(2, "0")}`;
}
