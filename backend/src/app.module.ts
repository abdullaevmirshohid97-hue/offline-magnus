import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PatientsModule } from './patients/patients.module';
import { RoomsModule } from './rooms/rooms.module';
import { AdmissionsModule } from './admissions/admissions.module';
import { VisitsModule } from './visits/visits.module';
import { ProceduresModule } from './procedures/procedures.module';
import { InvoicesModule } from './invoices/invoices.module';
import { PaymentsModule } from './payments/payments.module';
import { AuditModule } from './audit/audit.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { HealthModule } from './health/health.module';
import { BillingModule } from './billing/billing.module';
import { DoctorsModule } from './doctors/doctors.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    UsersModule,
    PatientsModule,
    DoctorsModule,
    RoomsModule,
    AdmissionsModule,
    VisitsModule,
    ProceduresModule,
    InvoicesModule,
    PaymentsModule,
    AuditModule,
    DashboardModule,
    HealthModule,
    BillingModule,
  ],
})
export class AppModule {}
