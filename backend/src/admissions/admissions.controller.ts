import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import { AdmissionsService } from './admissions.service';
import { CreateAdmissionDto, UpdateAdmissionDto } from './dto/create-admission.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuditInterceptor } from '../common/interceptors/audit.interceptor';

@Controller('admissions')
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(AuditInterceptor)
export class AdmissionsController {
  constructor(private service: AdmissionsService) {}

  @Post()
  create(@Body() dto: CreateAdmissionDto, @CurrentUser() user: any) {
    return this.service.create(dto, user.clinicId);
  }

  @Get()
  findAll(@CurrentUser() user: any, @Query('status') status?: string, @Query('page') page?: number, @Query('limit') limit?: number) {
    return this.service.findAll(user.clinicId, status, page, limit);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.findOne(id, user.clinicId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAdmissionDto, @CurrentUser() user: any) {
    return this.service.update(id, dto, user.clinicId);
  }
}
