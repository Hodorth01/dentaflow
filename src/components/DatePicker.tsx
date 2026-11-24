"use client";

import { useRouter } from "next/navigation";

import { inputClass, labelClass } from "@/components/ui";

export function DatePicker({
  value,
  basePath,
  label = "Date",
}: {
  value: string;
  basePath: string;
  label?: string;
}) {
  const router = useRouter();

  return (
    <div className="space-y-1">
      <label htmlFor="date" className={labelClass}>
        {label}
      </label>
      <input
        id="date"
        type="date"
        value={value}
        className={inputClass}
        onChange={(event) => {
          const params = new URLSearchParams();
          if (event.target.value) params.set("date", event.target.value);
          const query = params.toString();
          router.push(query ? `${basePath}?${query}` : basePath);
        }}
      />
    </div>
  );
}
