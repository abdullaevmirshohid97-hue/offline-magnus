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

  async getOccupancy(clinicId: string) {
    const [totalBeds, occupiedBeds] = await Promise.all([
      this.prisma.bed.count({ where: { clinicId, isActive: true } }),
      this.prisma.bed.count({ where: { clinicId, isActive: true, isOccupied: true } }),
    ]);
    return { totalBeds, occupiedBeds, availableBeds: totalBeds - occupiedBeds, occupancyRate: totalBeds > 0 ? ((occupiedBeds / totalBeds) * 100).toFixed(1) : '0' };
  }
}
