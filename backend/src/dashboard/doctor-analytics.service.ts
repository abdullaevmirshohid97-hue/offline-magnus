import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DoctorAnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getDoctorStats(clinicId: string) {
    const doctors = await this.prisma.doctor.findMany({
      where: { clinicId, isActive: true },
      orderBy: { lastName: 'asc' },
    });

    const stats: any[] = [];
    for (const doctor of doctors) {
      const [activePatients, totalProcedures, admissions, revenue] = await Promise.all([
        this.prisma.admission.count({
          where: { doctorId: doctor.id, clinicId, status: 'ADMITTED' },
        }),
        this.prisma.procedureLog.count({
          where: { doctorId: doctor.id, clinicId },
        }),
        this.prisma.admission.findMany({
          where: { doctorId: doctor.id, clinicId },
          select: { admissionDate: true, dischargeDate: true, status: true },
        }),
        this.prisma.invoiceItem.aggregate({
          where: {
            clinicId,
            invoice: {
              patientId: {
                in: (await this.prisma.admission.findMany({
                  where: { doctorId: doctor.id, clinicId },
                  select: { patientId: true },
                })).map(a => a.patientId),
              },
            },
          },
          _sum: { total: true },
        }),
      ]);

      const completedAdmissions = admissions.filter(a => a.dischargeDate);
      const avgStayDays = completedAdmissions.length > 0
        ? completedAdmissions.reduce((sum, a) => {
            const days = Math.ceil((new Date(a.dischargeDate!).getTime() - new Date(a.admissionDate).getTime()) / (1000 * 60 * 60 * 24));
            return sum + days;
          }, 0) / completedAdmissions.length
        : 0;

      const totalRevenue = Number(revenue._sum?.total || 0);

      stats.push({
        id: doctor.id,
        name: `Dr. ${doctor.firstName} ${doctor.lastName}`,
        specialty: doctor.specialty,
        activePatients,
        totalProcedures,
        totalAdmissions: admissions.length,
        avgStayDays: Math.round(avgStayDays * 10) / 10,
        totalRevenue,
      });
    }

    return stats;
  }

  async getDepartmentRevenue(clinicId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monthAgo = new Date(today);
    monthAgo.setDate(monthAgo.getDate() - 30);

    const departments = ['DEPT1', 'DEPT2'];
    const result: Record<string, any> = {};

    for (const dept of departments) {
      const beds = await this.prisma.bed.findMany({
        where: { clinicId, room: { department: dept as any } },
        select: { id: true },
      });
      const bedIds = beds.map(b => b.id);

      const admissions = await this.prisma.admission.findMany({
        where: { bedId: { in: bedIds }, clinicId },
        select: { patientId: true },
      });
      const patientIds = [...new Set(admissions.map(a => a.patientId))];

      const invoiceRevenue = await this.prisma.payment.aggregate({
        where: {
          clinicId,
          paidAt: { gte: monthAgo },
          invoice: { patientId: { in: patientIds } },
        },
        _sum: { amount: true },
      });

      const debt = await this.prisma.invoice.aggregate({
        where: {
          clinicId,
          patientId: { in: patientIds },
          status: { in: ['ISSUED', 'PARTIALLY_PAID'] },
        },
        _sum: { total: true },
      });

      const debtPayments = await this.prisma.payment.aggregate({
        where: {
          clinicId,
          invoice: {
            patientId: { in: patientIds },
            status: { in: ['ISSUED', 'PARTIALLY_PAID'] },
          },
        },
        _sum: { amount: true },
      });

      result[dept] = {
        monthlyRevenue: Number(invoiceRevenue._sum.amount || 0),
        totalDebt: Math.max(0, Number(debt._sum.total || 0) - Number(debtPayments._sum.amount || 0)),
      };
    }

    return result;
  }
}
