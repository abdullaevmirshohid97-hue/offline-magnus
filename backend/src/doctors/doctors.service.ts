import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDoctorDto, UpdateDoctorDto } from './dto/create-doctor.dto';

@Injectable()
export class DoctorsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateDoctorDto, clinicId: string) {
    return this.prisma.doctor.create({
      data: { ...dto, clinicId },
    });
  }

  async findAll(clinicId: string) {
    return this.prisma.doctor.findMany({
      where: { clinicId, isActive: true },
      orderBy: { lastName: 'asc' },
    });
  }

  async findOne(id: string, clinicId: string) {
    const doctor = await this.prisma.doctor.findFirst({
      where: { id, clinicId },
      include: { admissions: { where: { status: 'ADMITTED' }, take: 10, orderBy: { admissionDate: 'desc' } } },
    });
    if (!doctor) throw new NotFoundException('Doctor not found');
    return doctor;
  }

  async update(id: string, dto: UpdateDoctorDto, clinicId: string) {
    await this.findOne(id, clinicId);
    return this.prisma.doctor.update({ where: { id }, data: dto });
  }
}
