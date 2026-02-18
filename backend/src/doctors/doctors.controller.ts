import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import { DoctorsService } from './doctors.service';
import { CreateDoctorDto, UpdateDoctorDto } from './dto/create-doctor.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuditInterceptor } from '../common/interceptors/audit.interceptor';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('doctors')
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(AuditInterceptor)
export class DoctorsController {
  constructor(private service: DoctorsService) {}

  @Post()
  @Roles(Role.DIRECTOR)
  create(@Body() dto: CreateDoctorDto, @CurrentUser() user: any) {
    return this.service.create(dto, user.clinicId);
  }

  @Get()
  findAll(@CurrentUser() user: any, @Query('all') all?: string) {
    return this.service.findAll(user.clinicId, all === 'true');
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.findOne(id, user.clinicId);
  }

  @Patch(':id')
  @Roles(Role.DIRECTOR)
  update(@Param('id') id: string, @Body() dto: UpdateDoctorDto, @CurrentUser() user: any) {
    return this.service.update(id, dto, user.clinicId);
  }

  @Patch(':id/deactivate')
  @Roles(Role.DIRECTOR)
  deactivate(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.deactivate(id, user.clinicId);
  }
}
