import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('audit')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.DIRECTOR)
export class AuditController {
  constructor(private service: AuditService) {}

  @Get()
  findAll(@CurrentUser() user: any, @Query('entity') entity?: string, @Query('action') action?: string, @Query('page') page?: number, @Query('limit') limit?: number) {
    return this.service.findAll(user.clinicId, entity, action, page, limit);
  }
}
