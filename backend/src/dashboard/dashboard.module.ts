import { Module } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { DoctorAnalyticsService } from './doctor-analytics.service';
import { DashboardController } from './dashboard.controller';

@Module({
  controllers: [DashboardController],
  providers: [DashboardService, DoctorAnalyticsService],
  exports: [DoctorAnalyticsService],
})
export class DashboardModule {}
