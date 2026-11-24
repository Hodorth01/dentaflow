"use client";

import { useState, useTransition } from "react";

import { bookAppointmentAction } from "@/actions/booking";
import { Banner } from "@/components/Banner";
import { SlotGrid } from "@/components/SlotGrid";
import { inputClass, labelClass, primaryButtonClass } from "@/components/ui";
import { useAppointmentSelection, type SelectOption } from "@/components/useAppointmentSelection";

export function BookForm({
  dentists,
  services,
  todayISO,
}: {
  dentists: SelectOption[];
  services: SelectOption[];
  todayISO: string;
}) {
  const selection = useAppointmentSelection(dentists, services, todayISO);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const service = services.find((item) => item.id === selection.serviceId);
  const dentist = dentists.find((item) => item.id === selection.dentistId);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const startTime = selection.startTime;
    if (!startTime) {
      setError("Choose a free time slot.");
      return;
    }

    startTransition(async () => {
      const result = await bookAppointmentAction({
        dentistId: selection.dentistId,
        serviceId: selection.serviceId,
        dateISO: selection.dateISO,
        startTime,
      });
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <Banner tone="error">{error}</Banner>}

      <div className="space-y-1">
        <label htmlFor="dentist" className={labelClass}>
          Dentist
        </label>
        <select
          id="dentist"
          className={inputClass}
          value={selection.dentistId}
          onChange={(event) => selection.setDentistId(Number(event.target.value))}
        >
          {dentists.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
              {item.detail ? ` · ${item.detail}` : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label htmlFor="date" className={labelClass}>
          Date
        </label>
        <input
          id="date"
          type="date"
          className={inputClass}
          value={selection.dateISO}
          onChange={(event) => selection.setDateISO(event.target.value)}
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="service" className={labelClass}>
          Service
        </label>
        <select
          id="service"
          className={inputClass}
          value={selection.serviceId}
          onChange={(event) => selection.setServiceId(Number(event.target.value))}
        >
          {services.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <span className={labelClass}>Free times</span>
        {selection.slotsError && <p className="text-xs text-red-600">{selection.slotsError}</p>}
        <div className="pt-1">
          {selection.loadingSlots ? (
            <p className="text-sm text-neutral-500">Loading free times…</p>
          ) : (
            <SlotGrid
              available={selection.slots}
              value={selection.startTime}
              onChange={selection.setStartTime}
            />
          )}
        </div>
        <p className="text-xs text-neutral-500">
          Crossed-out times are booked. Every appointment is 30 minutes.
        </p>
      </div>

      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending
          ? "Booking…"
          : `Book ${service?.name ?? "appointment"}, ${selection.startTime ?? "--:--"}, ${
              dentist?.name ?? ""
            }`}
      </button>
    </form>
  );
}
