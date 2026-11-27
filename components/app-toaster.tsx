"use client";

import { Toaster } from "react-hot-toast";

export function AppToaster() {
  return (
    <Toaster
      position="top-center"
      containerStyle={{ top: 18 }}
      toastOptions={{
        duration: 3800,
        style: {
          borderRadius: "16px",
          background: "#1c1733",
          color: "#f6f3ff",
          fontSize: "14px",
          fontWeight: 600,
          padding: "12px 16px",
        },
        success: { iconTheme: { primary: "#6d4dff", secondary: "#f6f3ff" } },
        error: { iconTheme: { primary: "#ff8b8b", secondary: "#1c1733" } },
      }}
    />
  );
}
