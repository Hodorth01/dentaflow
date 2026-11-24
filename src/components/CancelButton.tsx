"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { cancelAppointmentAction } from "@/actions/booking";

export function CancelButton({ appointmentId }: { appointmentId: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    setError(null);
    if (!window.confirm("Cancel this appointment?")) return;

    startTransition(async () => {
      const result = await cancelAppointmentAction(appointmentId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className="rounded-md border border-neutral-400 px-4 py-2 text-sm font-medium hover:border-black disabled:opacity-60"
      >
        {pending ? "Cancelling…" : "Cancel"}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
