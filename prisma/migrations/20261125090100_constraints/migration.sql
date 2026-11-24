-- Business-rule constraints enforced at the database level (BR-01, BR-02, BR-04).

-- A dentist's 30-minute slot can be BOOKED only once. Cancelled rows are kept
-- but do not block the slot, so the predicate is limited to BOOKED.
CREATE UNIQUE INDEX "appointments_dentist_slot_booked_key"
    ON "appointments" ("dentist_id", "appt_date", "start_time")
    WHERE "status" = 'BOOKED';

-- A patient cannot hold two BOOKED appointments at the same date and time.
CREATE UNIQUE INDEX "appointments_patient_slot_booked_key"
    ON "appointments" ("patient_id", "appt_date", "start_time")
    WHERE "status" = 'BOOKED';

-- Only the 16 valid 30-minute slots (09:00 .. 16:30) may be stored.
ALTER TABLE "appointments"
    ADD CONSTRAINT "appointments_valid_start_time"
    CHECK ("start_time" IN (
        '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30',
        '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'
    ));

-- The clinic works Sunday to Thursday only (Postgres DOW: 0=Sun .. 4=Thu).
ALTER TABLE "appointments"
    ADD CONSTRAINT "appointments_clinic_days"
    CHECK (EXTRACT(DOW FROM "appt_date") IN (0, 1, 2, 3, 4));
