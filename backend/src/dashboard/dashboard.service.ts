import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getStats(clinicId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);

    const monthAgo = new Date(today);
    monthAgo.setDate(monthAgo.getDate() - 30);

    const [
      totalPatients,
      activeAdmissions,
      todayVisits,
      totalBeds,
      occupiedBeds,
      pendingInvoices,
      todayPayments,
      weekPayments,
      monthPayments,
      totalDebt,
      todayInvoiceCount,
      recentPaymentsList,
      procedureStats,
    ] = await Promise.all([
      this.prisma.patient.count({ where: { clinicId, isActive: true } }),
      this.prisma.admission.count({ where: { clinicId, status: 'ADMITTED' } }),
      this.prisma.dailyVisit.count({ where: { clinicId, visitDate: { gte: today } } }),
      this.prisma.bed.count({ where: { clinicId, isActive: true } }),
      this.prisma.bed.count({ where: { clinicId, isActive: true, isOccupied: true } }),
      this.prisma.invoice.count({ where: { clinicId, status: { in: ['DRAFT', 'ISSUED', 'PARTIALLY_PAID'] } } }),
      this.prisma.payment.aggregate({ where: { clinicId, paidAt: { gte: today } }, _sum: { amount: true } }),
      this.prisma.payment.aggregate({ where: { clinicId, paidAt: { gte: weekAgo } }, _sum: { amount: true } }),
      this.prisma.payment.aggregate({ where: { clinicId, paidAt: { gte: monthAgo } }, _sum: { amount: true } }),
      this.prisma.invoice.aggregate({
        where: { clinicId, status: { in: ['ISSUED', 'PARTIALLY_PAID'] } },
        _sum: { total: true },
      }),
      this.prisma.invoice.count({ where: { clinicId, createdAt: { gte: today } } }),
      this.prisma.payment.findMany({
        where: { clinicId },
        include: { invoice: { include: { patient: true } } },
        orderBy: { paidAt: 'desc' },
        take: 10,
      }),
      this.prisma.invoiceItem.groupBy({
        by: ['description'],
        where: { clinicId, createdAt: { gte: monthAgo } },
        _count: true,
        _sum: { total: true },
        orderBy: { _count: { description: 'desc' } },
        take: 10,
      }),
    ]);

    const debtPaidSoFar = await this.prisma.payment.aggregate({
      where: {
        clinicId,
        invoice: { status: { in: ['ISSUED', 'PARTIALLY_PAID'] } },
      },
      _sum: { amount: true },
    });

    const actualDebt = Number(totalDebt._sum.total || 0) - Number(debtPaidSoFar._sum.amount || 0);

    return {
      totalPatients,
      activeAdmissions,
      todayVisits,
      bedOccupancy: {
        total: totalBeds,
        occupied: occupiedBeds,
        available: totalBeds - occupiedBeds,
        rate: totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
      },
      pendingInvoices,
      todayRevenue: todayPayments._sum.amount || 0,
      weeklyRevenue: weekPayments._sum.amount || 0,
      monthlyRevenue: monthPayments._sum.amount || 0,
      totalDebt: actualDebt > 0 ? actualDebt : 0,
      dailyProcedures: todayInvoiceCount,
      recentPayments: recentPaymentsList.map((p) => ({
        id: p.id,
        amount: p.amount,
        method: p.method,
        date: p.paidAt,
        patient: p.invoice?.patient
          ? `${p.invoice.patient.firstName} ${p.invoice.patient.lastName}`
          : 'Unknown',
        invoiceNumber: p.invoice?.invoiceNumber || '',
      })),
      topProcedures: procedureStats.map((p) => ({
        name: p.description,
        count: p._count,
        revenue: p._sum.total || 0,
      })),
    };
  }
}
