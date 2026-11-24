"use client";

import { slotLabels } from "@/lib/slots";

export function SlotGrid({
  available,
  value,
  onChange,
  disabled = false,
}: {
  available: string[];
  value: string | null;
  onChange: (label: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {slotLabels().map((label) => {
        const isAvailable = available.includes(label);
        const isSelected = value === label;

        return (
          <button
            key={label}
            type="button"
            disabled={!isAvailable || disabled}
            onClick={() => onChange(label)}
            aria-pressed={isSelected}
            className={`rounded-md border px-1 py-2 text-sm ${
              isSelected
                ? "border-black bg-black text-white"
                : isAvailable
                  ? "border-neutral-400 bg-white text-neutral-900 hover:border-black"
                  : "cursor-not-allowed border-dashed border-neutral-300 text-neutral-400 line-through"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
