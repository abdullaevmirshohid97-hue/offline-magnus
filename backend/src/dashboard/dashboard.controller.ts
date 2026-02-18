import { Controller, Get, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { DoctorAnalyticsService } from './doctor-analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(
    private service: DashboardService,
    private doctorAnalytics: DoctorAnalyticsService,
  ) {}

  @Get()
  getStats(@CurrentUser() user: any) {
    return this.service.getStats(user.clinicId);
  }

  @Get('doctor-stats')
  @UseGuards(RolesGuard)
  @Roles(Role.DIRECTOR)
  getDoctorStats(@CurrentUser() user: any) {
    return this.doctorAnalytics.getDoctorStats(user.clinicId);
  }

  @Get('department-revenue')
  @UseGuards(RolesGuard)
  @Roles(Role.DIRECTOR)
  getDepartmentRevenue(@CurrentUser() user: any) {
    return this.doctorAnalytics.getDepartmentRevenue(user.clinicId);
  }
}
