import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateVisitDto, UpdateVisitDto } from './dto/create-visit.dto';

@Injectable()
export class VisitsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateVisitDto, clinicId: string) {
    return this.prisma.dailyVisit.create({
      data: { ...dto, clinicId },
      include: { patient: true },
    });
  }

  async findAll(clinicId: string, patientId?: string, date?: string, page = 1, limit = 20) {
    const where: any = { clinicId };
    if (patientId) where.patientId = patientId;
    if (date) {
      const d = new Date(date);
      where.visitDate = { gte: d, lt: new Date(d.getTime() + 86400000) };
    }

    const [data, total] = await Promise.all([
      this.prisma.dailyVisit.findMany({
        where,
        include: { patient: true },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { visitDate: 'desc' },
      }),
      this.prisma.dailyVisit.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string, clinicId: string) {
    const visit = await this.prisma.dailyVisit.findFirst({
      where: { id, clinicId },
      include: { patient: true, admission: true },
    });
    if (!visit) throw new NotFoundException('Visit not found');
    return visit;
  }

  async update(id: string, dto: UpdateVisitDto, clinicId: string) {
    await this.findOne(id, clinicId);
    return this.prisma.dailyVisit.update({
      where: { id },
      data: dto,
      include: { patient: true },
    });
  }
}
