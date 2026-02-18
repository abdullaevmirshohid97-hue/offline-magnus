import { Controller, Post, Body, UseGuards, Get, Req, HttpCode, HttpStatus, Query } from '@nestjs/common';
import { AuthService } from './auth.service';
import { MfaLoginDto } from './dto/mfa-login.dto';
import { RegisterDto } from './dto/register.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { VerifyTotpDto } from './dto/verify-totp.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '@prisma/client';
import { Request } from 'express';
import { getLangFromHeader } from '../common/i18n/messages';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: MfaLoginDto, @Req() req: Request) {
    const lang = getLangFromHeader(req.headers['accept-language']);
    return this.authService.login(dto, req.ip, req.headers['user-agent'], lang);
  }

  @Post('register')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DIRECTOR)
  async register(@Body() dto: RegisterDto, @CurrentUser() user: any, @Req() req: Request) {
    const lang = getLangFromHeader(req.headers['accept-language']);
    return this.authService.register(dto, user, lang);
  }

  @Post('register/initial')
  async registerInitial(@Body() dto: RegisterDto, @Req() req: Request) {
    const userCount = await this.authService['prisma'].user.count();
    if (userCount > 0) {
      throw new Error('Initial registration is only available when no users exist');
    }
    dto.role = Role.DIRECTOR;
    const lang = getLangFromHeader(req.headers['accept-language']);
    return this.authService.register(dto, undefined, lang);
  }

  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@CurrentUser() user: any) {
    return this.authService.refreshTokens(user.id, user.refreshToken);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@CurrentUser('id') userId: string) {
    return this.authService.logout(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  async getProfile(@CurrentUser('id') userId: string) {
    return this.authService.getProfile(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  async changePassword(@Body() dto: ChangePasswordDto, @CurrentUser('id') userId: string, @Req() req: Request) {
    const lang = getLangFromHeader(req.headers['accept-language']);
    return this.authService.changePassword(userId, dto, lang);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DIRECTOR)
  @Post('force-reset')
  @HttpCode(HttpStatus.OK)
  async forceReset(@Body() body: { userId: string; newPassword: string }, @CurrentUser('id') directorId: string, @Req() req: Request) {
    const lang = getLangFromHeader(req.headers['accept-language']);
    return this.authService.forcePasswordReset(directorId, body.userId, body.newPassword, lang);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DIRECTOR)
  @Get('login-history')
  async getLoginHistory(@CurrentUser() user: any, @Query('limit') limit?: string) {
    return this.authService.getLoginHistory(user.clinicId, limit ? parseInt(limit, 10) : 50);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DIRECTOR)
  @Post('totp/setup')
  @HttpCode(HttpStatus.OK)
  async setupTotp(@CurrentUser('id') userId: string) {
    return this.authService.setupTotp(userId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DIRECTOR)
  @Post('totp/verify')
  @HttpCode(HttpStatus.OK)
  async verifyTotp(@Body() dto: VerifyTotpDto, @CurrentUser('id') userId: string, @Req() req: Request) {
    const lang = getLangFromHeader(req.headers['accept-language']);
    return this.authService.verifyAndEnableTotp(userId, dto.code, lang);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DIRECTOR)
  @Post('totp/disable')
  @HttpCode(HttpStatus.OK)
  async disableTotp(@Body() body: { password: string }, @CurrentUser('id') userId: string, @Req() req: Request) {
    const lang = getLangFromHeader(req.headers['accept-language']);
    return this.authService.disableTotp(userId, body.password, lang);
  }
}
