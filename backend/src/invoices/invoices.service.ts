import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInvoiceDto, UpdateInvoiceDto } from './dto/create-invoice.dto';

@Injectable()
export class InvoicesService {
  constructor(private prisma: PrismaService) {}

  private generateInvoiceNumber(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const r = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
    return `INV-${y}${m}${d}-${r}`;
  }

  async create(dto: CreateInvoiceDto, clinicId: string) {
    const items = dto.items.map((item) => ({
      clinicId,
      procedureId: item.procedureId || null,
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: item.quantity * item.unitPrice,
    }));

    const subtotal = items.reduce((sum, i) => sum + i.total, 0);

    return this.prisma.invoice.create({
      data: {
        clinicId,
        patientId: dto.patientId,
        invoiceNumber: this.generateInvoiceNumber(),
        subtotal,
        total: subtotal,
        notes: dto.notes,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        items: { create: items },
      },
      include: { items: true, patient: true },
    });
  }

  async findAll(clinicId: string, status?: string, page = 1, limit = 20) {
    const where: any = { clinicId };
    if (status) where.status = status;

    const [data, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where,
        include: { patient: true, _count: { select: { payments: true } } },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.invoice.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string, clinicId: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id, clinicId },
      include: { items: { include: { procedure: true } }, payments: true, patient: true },
    });
    if (!invoice) throw new NotFoundException('Invoice not found');
    return invoice;
  }

  async update(id: string, dto: UpdateInvoiceDto, clinicId: string) {
    const invoice = await this.findOne(id, clinicId);
    const data: any = { ...dto };

    if (dto.discount !== undefined || dto.tax !== undefined) {
      const subtotal = Number(invoice.subtotal);
      const discount = dto.discount !== undefined ? dto.discount : Number(invoice.discount);
      const tax = dto.tax !== undefined ? dto.tax : Number(invoice.tax);
      data.total = subtotal - discount + tax;
    }

    if (dto.status === 'ISSUED') {
      data.issuedAt = new Date();
    }

    return this.prisma.invoice.update({ where: { id }, data, include: { items: true, patient: true } });
  }
}
