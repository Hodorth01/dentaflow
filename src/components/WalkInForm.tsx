"use client";

import { useState, useTransition } from "react";

import { createWalkInAction, findPatientAction } from "@/actions/booking";
import { Banner } from "@/components/Banner";
import { SlotGrid } from "@/components/SlotGrid";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/ui";
import { useAppointmentSelection, type SelectOption } from "@/components/useAppointmentSelection";

export function WalkInForm({
  dentists,
  services,
  todayISO,
}: {
  dentists: SelectOption[];
  services: SelectOption[];
  todayISO: string;
}) {
  const selection = useAppointmentSelection(dentists, services, todayISO);
  const [mobile, setMobile] = useState("");
  const [fullName, setFullName] = useState("");
  const [found, setFound] = useState<boolean | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lookingUp, startLookup] = useTransition();
  const [pending, startTransition] = useTransition();

  function handleFind() {
    setLookupError(null);
    setError(null);
    startLookup(async () => {
      const result = await findPatientAction(mobile);
      if (result.error) {
        setLookupError(result.error);
        setFound(null);
        return;
      }
      if (result.found) {
        setFound(true);
        setFullName(result.fullName ?? "");
      } else {
        setFound(false);
        setFullName("");
      }
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (found === null) {
      setError("Enter the mobile number and press Find first.");
      return;
    }
    if (!selection.startTime) {
      setError("Choose a free time slot.");
      return;
    }

    const startTime = selection.startTime;
    startTransition(async () => {
      const result = await createWalkInAction({
        mobile,
        fullName: found ? undefined : fullName,
        dentistId: selection.dentistId,
        serviceId: selection.serviceId,
        dateISO: selection.dateISO,
        startTime,
      });
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <Banner tone="error">{error}</Banner>}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-lg border border-neutral-300 p-4">
          <h2 className="mb-3 text-lg font-semibold">1. Patient</h2>

          <div className="space-y-1">
            <label htmlFor="mobile" className={labelClass}>
              Mobile number
            </label>
            <div className="flex gap-2">
              <input
                id="mobile"
                className={inputClass}
                value={mobile}
                placeholder="05XXXXXXXX"
                onChange={(event) => {
                  setMobile(event.target.value);
                  setFound(null);
                  setFullName("");
                }}
              />
              <button type="button" onClick={handleFind} disabled={lookingUp} className={secondaryButtonClass}>
                {lookingUp ? "Finding…" : "Find"}
              </button>
            </div>
            {lookupError && <p className="text-xs text-red-600">{lookupError}</p>}
          </div>

          {found === true && (
            <p className="mt-3 text-sm">
              Found patient: <span className="font-semibold">{fullName}</span>
            </p>
          )}

          {found === false && (
            <div className="mt-3 space-y-1">
              <p className="text-sm text-neutral-600">
                Not found. Enter the name to add a new patient.
              </p>
              <label htmlFor="fullName" className={labelClass}>
                Full name
              </label>
              <input
                id="fullName"
                className={inputClass}
                value={fullName}
                placeholder="First and last name"
                onChange={(event) => setFullName(event.target.value)}
              />
            </div>
          )}
        </section>

        <section className="rounded-lg border border-neutral-300 p-4">
          <h2 className="mb-3 text-lg font-semibold">2. Appointment</h2>

          <div className="space-y-4">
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
            </div>
          </div>
        </section>
      </div>

      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Booking…" : "Book"}
      </button>
    </form>
  );
}
