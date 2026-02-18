import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoomDto, UpdateRoomDto, CreateBedDto, UpdateBedDto } from './dto/create-room.dto';

@Injectable()
export class RoomsService {
  constructor(private prisma: PrismaService) {}

  async createRoom(dto: CreateRoomDto, clinicId: string) {
    return this.prisma.room.create({ data: { ...dto, clinicId } });
  }

  async findAllRooms(clinicId: string) {
    return this.prisma.room.findMany({
      where: { clinicId },
      include: { beds: true },
      orderBy: { name: 'asc' },
    });
  }

  async findOneRoom(id: string, clinicId: string) {
    const room = await this.prisma.room.findFirst({
      where: { id, clinicId },
      include: { beds: { include: { admissions: { where: { status: 'ADMITTED' } } } } },
    });
    if (!room) throw new NotFoundException('Room not found');
    return room;
  }

  async updateRoom(id: string, dto: UpdateRoomDto, clinicId: string) {
    await this.findOneRoom(id, clinicId);
    return this.prisma.room.update({ where: { id }, data: dto });
  }

  async createBed(dto: CreateBedDto, clinicId: string) {
    return this.prisma.bed.create({ data: { ...dto, clinicId } });
  }

  async updateBed(id: string, dto: UpdateBedDto, clinicId: string) {
    const bed = await this.prisma.bed.findFirst({ where: { id, clinicId } });
    if (!bed) throw new NotFoundException('Bed not found');
    return this.prisma.bed.update({ where: { id }, data: dto });
  }

  async getRoomGrid(clinicId: string) {
    const rooms = await this.prisma.room.findMany({
      where: { clinicId, isActive: true },
      include: {
        beds: {
          where: { isActive: true },
          include: {
            admissions: {
              where: { status: 'ADMITTED' },
              include: {
                patient: {
                  include: {
                    invoices: {
                      where: {
                        status: { in: ['DRAFT', 'ISSUED', 'PARTIALLY_PAID'] },
                      },
                      select: { id: true, total: true, status: true },
                    },
                  },
                },
                doctor: { select: { id: true, firstName: true, lastName: true, specialty: true } },
              },
            },
          },
          orderBy: { number: 'asc' },
        },
      },
      orderBy: [{ floor: 'asc' }, { name: 'asc' }],
    });

    const grid: Record<string, Record<number, any[]>> = { DEPT1: {}, DEPT2: {} };
    const stats = {
      DEPT1: { total: 0, occupied: 0 },
      DEPT2: { total: 0, occupied: 0 },
    };

    for (const room of rooms) {
      const dept = room.department;
      if (!grid[dept]) grid[dept] = {};
      if (!grid[dept][room.floor]) grid[dept][room.floor] = [];
      grid[dept][room.floor].push(room);

      for (const bed of room.beds) {
        if (stats[dept]) {
          stats[dept].total++;
          if (bed.isOccupied) stats[dept].occupied++;
        }
      }
    }

    return { grid, stats };
  }

  async getDepartmentOccupancy(clinicId: string) {
    const departments = ['DEPT1', 'DEPT2'];
    const result: Record<string, { total: number; occupied: number; available: number; occupancyRate: string }> = {};

    for (const dept of departments) {
      const [total, occupied] = await Promise.all([
        this.prisma.bed.count({ where: { clinicId, isActive: true, room: { department: dept as any } } }),
        this.prisma.bed.count({ where: { clinicId, isActive: true, isOccupied: true, room: { department: dept as any } } }),
      ]);
      result[dept] = {
        total,
        occupied,
        available: total - occupied,
        occupancyRate: total > 0 ? ((occupied / total) * 100).toFixed(1) : '0',
      };
    }

    return result;
  }

  async getOccupancy(clinicId: string) {
    const [totalBeds, occupiedBeds] = await Promise.all([
      this.prisma.bed.count({ where: { clinicId, isActive: true } }),
      this.prisma.bed.count({ where: { clinicId, isActive: true, isOccupied: true } }),
    ]);
    return { totalBeds, occupiedBeds, availableBeds: totalBeds - occupiedBeds, occupancyRate: totalBeds > 0 ? ((occupiedBeds / totalBeds) * 100).toFixed(1) : '0' };
  }
}
