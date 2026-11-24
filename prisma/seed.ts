import "dotenv/config";
import { PrismaPostgresAdapter } from "@prisma/adapter-ppg";
import bcrypt from "bcryptjs";

import { PrismaClient, Role } from "../src/generated/prisma/client";
import { DEMO_PASSWORD, SERVICES } from "../src/lib/constants";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const prisma = new PrismaClient({ adapter: new PrismaPostgresAdapter({ connectionString }) });

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const name of SERVICES) {
    await prisma.service.upsert({ where: { name }, update: {}, create: { name } });
  }

  const dentists = [
    { fullName: "Dr. Alice Hassan", mobile: "0500000001", email: "alice@dentaflow.test", specialty: "General Dentistry" },
    { fullName: "Dr. Bashir Nasser", mobile: "0500000002", email: "bashir@dentaflow.test", specialty: "Orthodontics" },
    { fullName: "Dr. Carla Reyes", mobile: "0500000003", email: "carla@dentaflow.test", specialty: "Endodontics" },
  ];

  for (const dentist of dentists) {
    const user = await prisma.user.upsert({
      where: { mobile: dentist.mobile },
      update: { fullName: dentist.fullName, email: dentist.email, role: Role.DENTIST, passwordHash },
      create: {
        fullName: dentist.fullName,
        mobile: dentist.mobile,
        email: dentist.email,
        role: Role.DENTIST,
        passwordHash,
      },
    });
    await prisma.dentist.upsert({
      where: { userId: user.userId },
      update: { specialty: dentist.specialty },
      create: { userId: user.userId, specialty: dentist.specialty },
    });
  }

  await prisma.user.upsert({
    where: { mobile: "0500000100" },
    update: { role: Role.RECEPTIONIST, passwordHash },
    create: {
      fullName: "Front Desk",
      mobile: "0500000100",
      email: "reception@dentaflow.test",
      role: Role.RECEPTIONIST,
      passwordHash,
    },
  });

  const patients = [
    { fullName: "Sara Patient", mobile: "0500000201", email: "sara@dentaflow.test" },
    { fullName: "Omar Patient", mobile: "0500000202", email: "omar@dentaflow.test" },
  ];

  for (const patient of patients) {
    await prisma.user.upsert({
      where: { mobile: patient.mobile },
      update: { fullName: patient.fullName, email: patient.email, role: Role.PATIENT, passwordHash },
      create: {
        fullName: patient.fullName,
        mobile: patient.mobile,
        email: patient.email,
        role: Role.PATIENT,
        passwordHash,
      },
    });
  }

  // A walk-in patient: no email and no password until they register online (BR-06).
  await prisma.user.upsert({
    where: { mobile: "0500000299" },
    update: { fullName: "Walk-in Patient", role: Role.PATIENT },
    create: { fullName: "Walk-in Patient", mobile: "0500000299", role: Role.PATIENT },
  });

  console.log("Seed complete.");
  console.log(`Staff/patient demo password: ${DEMO_PASSWORD}`);
  console.log("Receptionist: 0500000100  |  Patient: 0500000201  |  Dentist: 0500000001");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
