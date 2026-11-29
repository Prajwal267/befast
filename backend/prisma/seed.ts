import "dotenv/config";
import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const PASSWORD = process.env.SEED_PASSWORD ?? "Password@123";

async function main() {
  const passwordHash = await bcrypt.hash(PASSWORD, 12);

  await prisma.user.upsert({
    where: { email: "admin@befast.local" },
    update: {},
    create: { email: "admin@befast.local", name: "Befast Admin", role: Role.ADMIN, passwordHash },
  });
  await prisma.user.upsert({
    where: { email: "patient@befast.local" },
    update: {},
    create: {
      email: "patient@befast.local",
      name: "Asha Rao",
      role: Role.PATIENT,
      phone: "9800000000",
      passwordHash,
      patient: { create: { city: "Bengaluru", address: "12, 2nd Main, Indiranagar, Bengaluru" } },
    },
  });

  const providers = [
    { email: "nurse1@befast.local", name: "Lakshmi Devi", role: Role.NURSE, specialty: "Elderly care", years: 9, rate: 450, quals: ["B.Sc Nursing", "Geriatric Care Certificate"], bio: "Compassionate nurse focused on daily care, mobility and medication support for seniors." },
    { email: "nurse2@befast.local", name: "Priya Nair", role: Role.NURSE, specialty: "Post-surgery care", years: 6, rate: 550, quals: ["GNM", "Wound Care Certification"], bio: "Wound dressing, drain care and recovery support after surgery." },
    { email: "doctor1@befast.local", name: "Dr. Ramesh Kumar", role: Role.DOCTOR, specialty: "General physician", years: 14, rate: 900, quals: ["MBBS", "MD (General Medicine)"], bio: "Home consultations for fever, chronic conditions and follow-ups." },
    { email: "doctor2@befast.local", name: "Dr. Sneha Iyer", role: Role.DOCTOR, specialty: "Pediatrics", years: 8, rate: 1100, quals: ["MBBS", "DCH"], bio: "Gentle home visits for infants and children." },
  ];

  for (const [i, p] of providers.entries()) {
    const existing = await prisma.user.findUnique({ where: { email: p.email } });
    if (existing) continue;
    const user = await prisma.user.create({
      data: {
        email: p.email,
        name: p.name,
        role: p.role,
        passwordHash,
        provider: {
          create: {
            specialty: p.specialty,
            city: "Bengaluru",
            bio: p.bio,
            yearsExperience: p.years,
            qualifications: p.quals,
            licenseNumber: `DEMO-${1000 + i}`,
            verified: true,
            hourlyRate: p.rate,
          },
        },
      },
      include: { provider: true },
    });
    await prisma.availability.createMany({
      data: [1, 2, 3, 4, 5, 6].map((d) => ({ providerId: user.provider!.id, dayOfWeek: d, startTime: "09:00", endTime: "17:00" })),
    });
  }
  console.log(`Seeded. Demo logins use password: ${PASSWORD}`);
  console.log("admin@befast.local, patient@befast.local, nurse1@befast.local, doctor1@befast.local ...");
}

main().finally(() => prisma.$disconnect());
