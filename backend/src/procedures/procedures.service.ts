import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProcedureDto, UpdateProcedureDto, CreateProcedurePriceDto } from './dto/create-procedure.dto';

@Injectable()
export class ProceduresService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateProcedureDto, clinicId: string) {
    return this.prisma.procedure.create({ data: { ...dto, clinicId } });
  }

  async findAll(clinicId: string, category?: string) {
    const where: any = { clinicId };
    if (category) where.category = category;
    return this.prisma.procedure.findMany({
      where,
      include: { prices: { where: { validTo: null }, orderBy: { validFrom: 'desc' }, take: 1 } },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string, clinicId: string) {
    const proc = await this.prisma.procedure.findFirst({
      where: { id, clinicId },
      include: { prices: { orderBy: { validFrom: 'desc' } } },
    });
    if (!proc) throw new NotFoundException('Procedure not found');
    return proc;
  }

  async update(id: string, dto: UpdateProcedureDto, clinicId: string) {
    await this.findOne(id, clinicId);
    return this.prisma.procedure.update({ where: { id }, data: dto });
  }

  async addPrice(dto: CreateProcedurePriceDto, clinicId: string) {
    await this.prisma.procedurePrice.updateMany({
      where: { procedureId: dto.procedureId, clinicId, validTo: null },
      data: { validTo: new Date() },
    });

    return this.prisma.procedurePrice.create({
      data: {
        procedureId: dto.procedureId,
        clinicId,
        price: dto.price,
        currency: dto.currency || 'USD',
        validFrom: dto.validFrom ? new Date(dto.validFrom) : new Date(),
        validTo: dto.validTo ? new Date(dto.validTo) : null,
      },
    });
  }
}
