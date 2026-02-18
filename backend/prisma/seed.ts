import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log('Database already seeded. Skipping.');
    return;
  }

  const hashedPassword = await bcrypt.hash('Director@123', 12);
  const clinicId = 'clinic-001';

  const director = await prisma.user.create({
    data: {
      email: 'director@clinic.local',
      password: hashedPassword,
      firstName: 'System',
      lastName: 'Director',
      role: Role.DIRECTOR,
      clinicId,
    },
  });

  const receptionPassword = await bcrypt.hash('Reception@123', 12);
  await prisma.user.create({
    data: {
      email: 'reception@clinic.local',
      password: receptionPassword,
      firstName: 'Front',
      lastName: 'Desk',
      role: Role.RECEPTION,
      clinicId,
    },
  });

  const room1 = await prisma.room.create({
    data: { name: 'Room 101', floor: 1, type: 'GENERAL', clinicId },
  });
  const room2 = await prisma.room.create({
    data: { name: 'Room 102', floor: 1, type: 'PRIVATE', clinicId },
  });
  const room3 = await prisma.room.create({
    data: { name: 'ICU-1', floor: 2, type: 'ICU', clinicId },
  });

  for (const room of [room1, room2, room3]) {
    const bedCount = room.type === 'PRIVATE' ? 1 : room.type === 'ICU' ? 2 : 4;
    for (let i = 1; i <= bedCount; i++) {
      await prisma.bed.create({
        data: { roomId: room.id, number: `${i}`, clinicId },
      });
    }
  }

  const procedures = [
    { code: 'CONS-001', name: 'General Consultation', category: 'Consultation', price: 50 },
    { code: 'CONS-002', name: 'Specialist Consultation', category: 'Consultation', price: 100 },
    { code: 'LAB-001', name: 'Complete Blood Count', category: 'Laboratory', price: 25 },
    { code: 'LAB-002', name: 'Blood Chemistry Panel', category: 'Laboratory', price: 45 },
    { code: 'IMG-001', name: 'X-Ray', category: 'Imaging', price: 75 },
    { code: 'IMG-002', name: 'Ultrasound', category: 'Imaging', price: 120 },
    { code: 'ROOM-001', name: 'Room Charge (General/day)', category: 'Room', price: 150 },
    { code: 'ROOM-002', name: 'Room Charge (Private/day)', category: 'Room', price: 300 },
    { code: 'ROOM-003', name: 'ICU Charge (per day)', category: 'Room', price: 500 },
  ];

  for (const p of procedures) {
    const proc = await prisma.procedure.create({
      data: { code: p.code, name: p.name, category: p.category, clinicId },
    });
    await prisma.procedurePrice.create({
      data: { procedureId: proc.id, price: p.price, clinicId },
    });
  }

  console.log('Seed completed successfully.');
  console.log('Director login: director@clinic.local / Director@123');
  console.log('Reception login: reception@clinic.local / Reception@123');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
