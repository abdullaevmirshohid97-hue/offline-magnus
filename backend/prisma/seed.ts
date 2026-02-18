import { PrismaClient, Role, Department } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const clinicId = 'clinic-001';

  const existingUsers = await prisma.user.count();
  if (existingUsers === 0) {
    const directorPass = await bcrypt.hash('direktor7377', 12);
    await prisma.user.create({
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
    console.log('Users seeded: azamat7377 / direktor7377, magnus123 / magnus123');
  } else {
    console.log('Users already exist, skipping user seed.');
  }

  const existingDoctors = await prisma.doctor.count();
  if (existingDoctors === 0) {
    const doctors = [
      { firstName: 'Akbar', lastName: 'Akbarov', specialty: 'Terapevt', phone: '+998901234567' },
      { firstName: 'Sardor', lastName: 'Saidov', specialty: 'Kardiolog', phone: '+998901234568' },
      { firstName: 'Dilnoza', lastName: 'Karimova', specialty: 'Nevropatolog', phone: '+998901234569' },
      { firstName: 'Bekzod', lastName: 'Tursunov', specialty: 'Xirurg', phone: '+998901234570' },
      { firstName: 'Malika', lastName: 'Rashidova', specialty: 'Pediatr', phone: '+998901234571' },
      { firstName: 'Jasur', lastName: 'Umarov', specialty: 'Anesteziolog', phone: '+998901234572' },
    ];
    for (const doc of doctors) {
      await prisma.doctor.create({ data: { ...doc, clinicId } });
    }
    console.log(`Seeded ${doctors.length} doctors.`);
  } else {
    console.log('Doctors already exist, skipping doctor seed.');
  }

  const existingRooms = await prisma.room.count();
  if (existingRooms > 3) {
    console.log('Rooms already seeded (>3 rooms found), skipping room seed.');
  } else {
    if (existingRooms > 0) {
      await prisma.bed.deleteMany({ where: { clinicId } });
      await prisma.room.deleteMany({ where: { clinicId } });
      console.log('Cleared old rooms/beds.');
    }

    // Dept 1: 4 floors × 10 rooms × 2 beds = 80 beds
    for (let floor = 1; floor <= 4; floor++) {
      for (let roomNum = 1; roomNum <= 10; roomNum++) {
        const name = `${floor}${roomNum.toString().padStart(2, '0')}`;
        const room = await prisma.room.create({
          data: { name, floor, type: 'GENERAL', department: Department.DEPT1, clinicId },
        });
        for (let bed = 1; bed <= 2; bed++) {
          await prisma.bed.create({
            data: { roomId: room.id, number: `${bed}`, clinicId },
          });
        }
      }
    }
    console.log('Dept 1: 40 rooms, 80 beds created.');

    // Dept 2: 3 floors × 6 rooms × 2 beds = 36 beds
    for (let floor = 1; floor <= 3; floor++) {
      for (let roomNum = 1; roomNum <= 6; roomNum++) {
        const name = `${floor}${roomNum.toString().padStart(2, '0')}`;
        const room = await prisma.room.create({
          data: { name, floor, type: 'GENERAL', department: Department.DEPT2, clinicId },
        });
        for (let bed = 1; bed <= 2; bed++) {
          await prisma.bed.create({
            data: { roomId: room.id, number: `${bed}`, clinicId },
          });
        }
      }
    }
    // Dept 2: 4 Lux rooms × 1 bed = 4 beds
    for (let luxNum = 1; luxNum <= 4; luxNum++) {
      const name = `L${luxNum}`;
      const room = await prisma.room.create({
        data: { name, floor: 1, type: 'LUX', department: Department.DEPT2, clinicId },
      });
      await prisma.bed.create({
        data: { roomId: room.id, number: '1', clinicId },
      });
    }
    console.log('Dept 2: 22 rooms (18 general + 4 lux), 40 beds created.');
  }

  const existingProcedures = await prisma.procedure.count();
  if (existingProcedures === 0) {
    const procedures = [
      { code: 'CONS-001', name: 'General Consultation', category: 'Consultation', price: 50000 },
      { code: 'CONS-002', name: 'Specialist Consultation', category: 'Consultation', price: 100000 },
      { code: 'LAB-001', name: 'Complete Blood Count', category: 'Laboratory', price: 25000 },
      { code: 'LAB-002', name: 'Blood Chemistry Panel', category: 'Laboratory', price: 45000 },
      { code: 'IMG-001', name: 'X-Ray', category: 'Imaging', price: 75000 },
      { code: 'IMG-002', name: 'Ultrasound', category: 'Imaging', price: 120000 },
      { code: 'ROOM-001', name: 'Room Charge (General/day)', category: 'Room', price: 150000 },
      { code: 'ROOM-002', name: 'Room Charge (Lux/day)', category: 'Room', price: 400000 },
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
    console.log('Procedures seeded.');
  }

  console.log('Seed completed.');
  console.log('Total rooms: 62 (40 Dept1 + 22 Dept2)');
  console.log('Total beds: 120 (80 Dept1 + 40 Dept2)');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
