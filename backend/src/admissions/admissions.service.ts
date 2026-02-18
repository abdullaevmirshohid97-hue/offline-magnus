import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAdmissionDto, UpdateAdmissionDto } from './dto/create-admission.dto';

@Injectable()
export class AdmissionsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateAdmissionDto, clinicId: string) {
    const bed = await this.prisma.bed.findFirst({
      where: { id: dto.bedId, clinicId },
      include: { room: true },
    });
    if (!bed) throw new NotFoundException('Bed not found');
    if (bed.isOccupied) throw new BadRequestException('Bed is already occupied');

    const doctor = await this.prisma.doctor.findFirst({
      where: { id: dto.doctorId, clinicId, isActive: true },
    });
    if (!doctor) throw new BadRequestException('Doctor not found or inactive');

    if (bed.room.type === 'LUX') {
      const activeInRoom = await this.prisma.admission.count({
        where: {
          bed: { roomId: bed.room.id },
          status: 'ADMITTED',
        },
      });
      if (activeInRoom > 0) throw new BadRequestException('Lux room already has a patient');
    }

    const [admission] = await this.prisma.$transaction([
      this.prisma.admission.create({
        data: {
          patientId: dto.patientId,
          bedId: dto.bedId,
          doctorId: dto.doctorId,
          diagnosis: dto.diagnosis,
          notes: dto.notes,
          clinicId,
        },
        include: { patient: true, bed: { include: { room: true } }, doctor: true },
      }),
      this.prisma.bed.update({ where: { id: dto.bedId }, data: { isOccupied: true } }),
    ]);

    return admission;
  }

  async findAll(clinicId: string, status?: string, page = 1, limit = 20) {
    const where: any = { clinicId };
    if (status) where.status = status;

    const [data, total] = await Promise.all([
      this.prisma.admission.findMany({
        where,
        include: { patient: true, bed: { include: { room: true } }, doctor: true },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { admissionDate: 'desc' },
      }),
      this.prisma.admission.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string, clinicId: string) {
    const admission = await this.prisma.admission.findFirst({
      where: { id, clinicId },
      include: { patient: true, bed: { include: { room: true } }, doctor: true, dailyVisits: { orderBy: { visitDate: 'desc' } } },
    });
    if (!admission) throw new NotFoundException('Admission not found');
    return admission;
  }

  async update(id: string, dto: UpdateAdmissionDto, clinicId: string) {
    const admission = await this.findOne(id, clinicId);
    const data: any = { ...dto };
    if (dto.dischargeDate) data.dischargeDate = new Date(dto.dischargeDate);

    if (dto.status === 'DISCHARGED' && admission.status === 'ADMITTED') {
      data.dischargeDate = data.dischargeDate || new Date();
      await this.prisma.bed.update({ where: { id: admission.bed.id }, data: { isOccupied: false } });
    }

    return this.prisma.admission.update({ where: { id }, data, include: { patient: true, bed: { include: { room: true } }, doctor: true } });
  }
}
