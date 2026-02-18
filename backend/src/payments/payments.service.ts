import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';

@Injectable()
export class PaymentsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreatePaymentDto, clinicId: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id: dto.invoiceId, clinicId },
      include: { payments: true },
    });

    if (!invoice) throw new NotFoundException('Invoice not found');
    if (invoice.status === 'CANCELLED') throw new BadRequestException('Cannot pay cancelled invoice');

    const totalPaid = invoice.payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const remaining = Number(invoice.total) - totalPaid;

    if (dto.amount > remaining) {
      throw new BadRequestException(`Payment exceeds remaining balance of ${remaining}`);
    }

    const payment = await this.prisma.payment.create({
      data: { ...dto, clinicId },
    });

    const newTotalPaid = totalPaid + dto.amount;
    const newStatus = newTotalPaid >= Number(invoice.total) ? 'PAID' : 'PARTIALLY_PAID';

    await this.prisma.invoice.update({
      where: { id: dto.invoiceId },
      data: { status: newStatus },
    });

    return payment;
  }

  async findByInvoice(invoiceId: string, clinicId: string) {
    return this.prisma.payment.findMany({
      where: { invoiceId, clinicId },
      orderBy: { paidAt: 'desc' },
    });
  }

  async findAll(clinicId: string, page = 1, limit = 20) {
    const [data, total] = await Promise.all([
      this.prisma.payment.findMany({
        where: { clinicId },
        include: { invoice: { include: { patient: true } } },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { paidAt: 'desc' },
      }),
      this.prisma.payment.count({ where: { clinicId } }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }
}
