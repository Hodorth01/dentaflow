"use client";

import { useEffect, useState, useTransition } from "react";

import { getFreeSlotsAction } from "@/actions/booking";

export type SelectOption = { id: number; name: string; detail?: string };

export function useAppointmentSelection(dentists: SelectOption[], services: SelectOption[], todayISO: string) {
  const [dentistId, setDentistId] = useState(dentists[0]?.id ?? 0);
  const [serviceId, setServiceId] = useState(services[0]?.id ?? 0);
  const [dateISO, setDateISO] = useState(todayISO);
  const [slots, setSlots] = useState<string[]>([]);
  const [startTime, setStartTime] = useState<string | null>(null);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [loadingSlots, startLoading] = useTransition();

  useEffect(() => {
    if (!dentistId || !dateISO) return;
    let cancelled = false;

    startLoading(async () => {
      const result = await getFreeSlotsAction({ dentistId, dateISO });
      if (cancelled) return;
      setSlots(result.slots);
      setSlotsError(result.error ?? null);
      setStartTime((current) => (current && result.slots.includes(current) ? current : null));
    });

    return () => {
      cancelled = true;
    };
  }, [dentistId, dateISO, startLoading]);

  return {
    dentistId,
    setDentistId,
    serviceId,
    setServiceId,
    dateISO,
    setDateISO,
    slots,
    startTime,
    setStartTime,
    slotsError,
    loadingSlots,
  };
}
