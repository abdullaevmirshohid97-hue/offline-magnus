import { Controller, Get, Post, Patch, Body, Param, UseGuards, UseInterceptors } from '@nestjs/common';
import { RoomsService } from './rooms.service';
import { CreateRoomDto, UpdateRoomDto, CreateBedDto, UpdateBedDto } from './dto/create-room.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuditInterceptor } from '../common/interceptors/audit.interceptor';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('rooms')
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(AuditInterceptor)
export class RoomsController {
  constructor(private service: RoomsService) {}

  @Post()
  @Roles(Role.DIRECTOR)
  createRoom(@Body() dto: CreateRoomDto, @CurrentUser() user: any) {
    return this.service.createRoom(dto, user.clinicId);
  }

  @Get()
  findAll(@CurrentUser() user: any) {
    return this.service.findAllRooms(user.clinicId);
  }

  @Get('grid')
  getRoomGrid(@CurrentUser() user: any) {
    return this.service.getRoomGrid(user.clinicId);
  }

  @Get('occupancy')
  getOccupancy(@CurrentUser() user: any) {
    return this.service.getOccupancy(user.clinicId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.findOneRoom(id, user.clinicId);
  }

  @Patch(':id')
  @Roles(Role.DIRECTOR)
  updateRoom(@Param('id') id: string, @Body() dto: UpdateRoomDto, @CurrentUser() user: any) {
    return this.service.updateRoom(id, dto, user.clinicId);
  }

  @Post('beds')
  @Roles(Role.DIRECTOR)
  createBed(@Body() dto: CreateBedDto, @CurrentUser() user: any) {
    return this.service.createBed(dto, user.clinicId);
  }

  @Patch('beds/:id')
  updateBed(@Param('id') id: string, @Body() dto: UpdateBedDto, @CurrentUser() user: any) {
    return this.service.updateBed(id, dto, user.clinicId);
  }
}
