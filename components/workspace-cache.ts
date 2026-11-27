"use client";

import { useLayoutEffect } from "react";
import { useRouter } from "next/navigation";
import type { DashBundle } from "@/lib/dashboard-types";

let cache: DashBundle | null = null;

export function readWorkspace() {
  return cache;
}

export function openWorkspace(bundle: DashBundle, next = "/dashboard") {
  cache = bundle;
  window.dispatchEvent(new CustomEvent("niko-workspace-open", { detail: next }));
}

export function clearWorkspace() {
  cache = null;
  window.dispatchEvent(new Event("niko-workspace-clear"));
}

export function rememberWorkspace(bundle: DashBundle) {
  cache = bundle;
}

export function useOpenWorkspace(state: { ok?: boolean; next?: string; workspace?: DashBundle }) {
  const router = useRouter();
  useLayoutEffect(() => {
    if (!state.ok) return;
    if (state.workspace) openWorkspace(state.workspace, state.next || "/dashboard");
    else router.replace(state.next || "/dashboard");
  }, [state.ok, state.next, state.workspace, router]);
}
