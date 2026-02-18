import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log('Database already seeded. Updating credentials...');
    const directorPass = await bcrypt.hash('direktor7377', 12);
    const receptionPass = await bcrypt.hash('magnus123', 12);

    await prisma.user.updateMany({
      where: { email: 'director@clinic.local' },
      data: {
        email: 'azamat7377',
        password: directorPass,
        mustChangePassword: true,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    await prisma.user.updateMany({
      where: { email: 'reception@clinic.local' },
      data: {
        email: 'magnus123',
        password: receptionPass,
        mustChangePassword: true,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    const dirUser = await prisma.user.findUnique({ where: { email: 'azamat7377' } });
    const recUser = await prisma.user.findUnique({ where: { email: 'magnus123' } });
    if (dirUser) console.log('Director updated: azamat7377 / direktor7377');
    if (recUser) console.log('Reception updated: magnus123 / magnus123');
    if (!dirUser && !recUser) console.log('No matching users found to update. Manual update may be needed.');
    return;
  }

  const clinicId = 'clinic-001';

  const directorPass = await bcrypt.hash('direktor7377', 12);
  const director = await prisma.user.create({
    data: {
      email: 'azamat7377',
      password: directorPass,
      firstName: 'Azamat',
      lastName: 'Director',
      role: Role.DIRECTOR,
      clinicId,
      mustChangePassword: true,
    },
  });

  const receptionPass = await bcrypt.hash('magnus123', 12);
  await prisma.user.create({
    data: {
      email: 'magnus123',
      password: receptionPass,
      firstName: 'Magnus',
      lastName: 'Reception',
      role: Role.RECEPTION,
      clinicId,
      mustChangePassword: true,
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
    { code: 'CONS-001', name: 'General Consultation', category: 'Consultation', price: 50000 },
    { code: 'CONS-002', name: 'Specialist Consultation', category: 'Consultation', price: 100000 },
    { code: 'LAB-001', name: 'Complete Blood Count', category: 'Laboratory', price: 25000 },
    { code: 'LAB-002', name: 'Blood Chemistry Panel', category: 'Laboratory', price: 45000 },
    { code: 'IMG-001', name: 'X-Ray', category: 'Imaging', price: 75000 },
    { code: 'IMG-002', name: 'Ultrasound', category: 'Imaging', price: 120000 },
    { code: 'ROOM-001', name: 'Room Charge (General/day)', category: 'Room', price: 150000 },
    { code: 'ROOM-002', name: 'Room Charge (Private/day)', category: 'Room', price: 300000 },
    { code: 'ROOM-003', name: 'ICU Charge (per day)', category: 'Room', price: 500000 },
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
  console.log('Director login: azamat7377 / direktor7377');
  console.log('Reception login: magnus123 / magnus123');
  console.log('Both accounts require password change on first login.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
