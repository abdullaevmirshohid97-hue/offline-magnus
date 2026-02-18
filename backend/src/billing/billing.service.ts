import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { QuickBillingDto } from './dto/quick-billing.dto';
import { t } from '../common/i18n/messages';

@Injectable()
export class BillingService {
  constructor(private prisma: PrismaService) {}

  private generateInvoiceNumber(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const r = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
    return `INV-${y}${m}${d}-${r}`;
  }

  async quickBill(dto: QuickBillingDto, clinicId: string, userId: string, lang?: string) {
    if (!dto.items.length) {
      throw new BadRequestException(t('billing.noProcedures', lang));
    }

    const patient = await this.prisma.patient.findFirst({
      where: { id: dto.patientId, clinicId },
    });
    if (!patient) throw new BadRequestException(t('patient.notFound', lang));

    const doctor = await this.prisma.doctor.findFirst({
      where: { id: dto.doctorId, clinicId, isActive: true },
    });
    if (!doctor) throw new BadRequestException(t('doctor.notFoundOrInactive', lang));

    const items = dto.items.map((item) => ({
      clinicId,
      procedureId: item.procedureId,
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: item.quantity * item.unitPrice,
    }));

    const subtotal = items.reduce((sum, i) => sum + i.total, 0);
    const discount = dto.discount || 0;
    const total = subtotal - discount;

    if (dto.amount > total) {
      throw new BadRequestException(t('billing.exceedsTotal', lang));
    }

    const invoice = await this.prisma.invoice.create({
      data: {
        clinicId,
        patientId: dto.patientId,
        invoiceNumber: this.generateInvoiceNumber(),
        subtotal,
        discount,
        total,
        status: dto.amount >= total ? 'PAID' : dto.amount > 0 ? 'PARTIALLY_PAID' : 'ISSUED',
        issuedAt: new Date(),
        notes: dto.notes,
        items: { create: items },
      },
      include: { items: { include: { procedure: true } }, patient: true },
    });

    let payment: any = null;
    if (dto.amount > 0) {
      payment = await this.prisma.payment.create({
        data: {
          clinicId,
          invoiceId: invoice.id,
          amount: dto.amount,
          method: dto.paymentMethod as any,
        },
      });
    }

    const activeAdmission = await this.prisma.admission.findFirst({
      where: { patientId: dto.patientId, clinicId, status: 'ADMITTED' },
    });

    if (activeAdmission) {
      for (const item of dto.items) {
        await this.prisma.procedureLog.create({
          data: {
            clinicId,
            procedureId: item.procedureId,
            doctorId: dto.doctorId,
            admissionId: activeAdmission.id,
            performedAt: new Date(),
          },
        });
      }
    }

    await this.prisma.auditLog.create({
      data: {
        clinicId,
        userId,
        action: 'CREATE',
        entity: 'BILLING',
        entityId: invoice.id,
        newValues: { invoiceNumber: invoice.invoiceNumber, total, paymentAmount: dto.amount, doctorId: dto.doctorId },
      },
    });

    return {
      invoice,
      payment,
      receiptData: {
        invoiceNumber: invoice.invoiceNumber,
        date: invoice.createdAt,
        patient: { name: `${patient.firstName} ${patient.lastName}`, phone: patient.phone },
        doctor: { name: `Dr. ${doctor.firstName} ${doctor.lastName}`, specialty: doctor.specialty },
        items: items.map((i) => ({ description: i.description, quantity: i.quantity, unitPrice: i.unitPrice, total: i.total })),
        subtotal,
        discount,
        total,
        paymentMethod: dto.paymentMethod,
        amountPaid: dto.amount,
      },
    };
  }
}
