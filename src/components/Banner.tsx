import type { ReactNode } from "react";

export function Banner({ tone = "success", children }: { tone?: "success" | "error"; children: ReactNode }) {
  return (
    <div
      className={`rounded-md border px-4 py-3 text-sm ${
        tone === "error"
          ? "border-red-500 bg-red-50 text-red-700"
          : "border-black bg-white text-neutral-900"
      }`}
      role={tone === "error" ? "alert" : "status"}
    >
      {children}
    </div>
  );
}
