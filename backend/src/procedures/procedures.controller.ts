import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import { ProceduresService } from './procedures.service';
import { CreateProcedureDto, UpdateProcedureDto, CreateProcedurePriceDto } from './dto/create-procedure.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuditInterceptor } from '../common/interceptors/audit.interceptor';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('procedures')
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(AuditInterceptor)
export class ProceduresController {
  constructor(private service: ProceduresService) {}

  @Post()
  @Roles(Role.DIRECTOR)
  create(@Body() dto: CreateProcedureDto, @CurrentUser() user: any) {
    return this.service.create(dto, user.clinicId);
  }

  @Get()
  findAll(@CurrentUser() user: any, @Query('category') category?: string) {
    return this.service.findAll(user.clinicId, category);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.findOne(id, user.clinicId);
  }

  @Patch(':id')
  @Roles(Role.DIRECTOR)
  update(@Param('id') id: string, @Body() dto: UpdateProcedureDto, @CurrentUser() user: any) {
    return this.service.update(id, dto, user.clinicId);
  }

  @Post('prices')
  @Roles(Role.DIRECTOR)
  addPrice(@Body() dto: CreateProcedurePriceDto, @CurrentUser() user: any) {
    return this.service.addPrice(dto, user.clinicId);
  }
}
