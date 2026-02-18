import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getStats(clinicId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalPatients,
      activeAdmissions,
      todayVisits,
      totalBeds,
      occupiedBeds,
      pendingInvoices,
      recentPayments,
    ] = await Promise.all([
      this.prisma.patient.count({ where: { clinicId, isActive: true } }),
      this.prisma.admission.count({ where: { clinicId, status: 'ADMITTED' } }),
      this.prisma.dailyVisit.count({ where: { clinicId, visitDate: { gte: today } } }),
      this.prisma.bed.count({ where: { clinicId, isActive: true } }),
      this.prisma.bed.count({ where: { clinicId, isActive: true, isOccupied: true } }),
      this.prisma.invoice.count({ where: { clinicId, status: { in: ['DRAFT', 'ISSUED', 'PARTIALLY_PAID'] } } }),
      this.prisma.payment.aggregate({ where: { clinicId, paidAt: { gte: today } }, _sum: { amount: true } }),
    ]);

    return {
      totalPatients,
      activeAdmissions,
      todayVisits,
      bedOccupancy: { total: totalBeds, occupied: occupiedBeds, available: totalBeds - occupiedBeds },
      pendingInvoices,
      todayRevenue: recentPayments._sum.amount || 0,
    };
  }
}
