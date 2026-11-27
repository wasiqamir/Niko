"use client";

import { useEffect } from "react";
import toast from "react-hot-toast";

export function ToastWatch({ message, tone = "error" }: { message?: string | null; tone?: "error" | "success" }) {
  useEffect(() => {
    if (!message) return;
    if (tone === "success") toast.success(message);
    else toast.error(message);
  }, [message, tone]);

  return null;
}
