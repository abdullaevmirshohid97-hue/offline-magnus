import { Injectable, UnauthorizedException, ConflictException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { OTP, generateSecret, generateURI, verifySync } from 'otplib';
import * as QRCode from 'qrcode';
import { PrismaService } from '../prisma/prisma.service';
import { MfaLoginDto } from './dto/mfa-login.dto';
import { RegisterDto } from './dto/register.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { Role } from '@prisma/client';
import { t } from '../common/i18n/messages';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  private validatePasswordPolicy(password: string, lang?: string): void {
    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!regex.test(password)) {
      throw new BadRequestException(t('auth.passwordPolicy', lang));
    }
  }

  async register(dto: RegisterDto, currentUser?: any, lang?: string) {
    if (dto.role === Role.DIRECTOR && (!currentUser || currentUser.role !== Role.DIRECTOR)) {
      throw new ForbiddenException(t('auth.notDirector', lang));
    }

    this.validatePasswordPolicy(dto.password, lang);

    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existing) {
      throw new ConflictException(t('auth.emailTaken', lang));
    }

    const hashedPassword = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: hashedPassword,
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: dto.role || Role.RECEPTION,
        clinicId: dto.clinicId || currentUser?.clinicId || 'default-clinic',
      },
    });

    const tokens = await this.generateTokens(user.id, user.email, user.role, user.clinicId);
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        clinicId: user.clinicId,
      },
      ...tokens,
    };
  }

  async login(dto: MfaLoginDto, ipAddress?: string, userAgent?: string, lang?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user || !user.isActive) {
      await this.logAudit('system', null, 'LOGIN_FAILED', ipAddress, userAgent);
      throw new UnauthorizedException(t('auth.invalidCredentials', lang));
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const remainingMs = user.lockedUntil.getTime() - Date.now();
      const remainingMinutes = Math.ceil(remainingMs / 60000);
      throw new UnauthorizedException(t('auth.accountLockedMinutes', lang, { minutes: remainingMinutes }));
    }

    const passwordValid = await bcrypt.compare(dto.password, user.password);
    if (!passwordValid) {
      const newAttempts = user.failedLoginAttempts + 1;
      const updateData: any = { failedLoginAttempts: newAttempts };

      if (newAttempts >= 5) {
        updateData.lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
        await this.logAudit(user.clinicId, user.id, 'ACCOUNT_LOCKED', ipAddress, userAgent);
      }

      await this.prisma.user.update({
        where: { id: user.id },
        data: updateData,
      });

      await this.logAudit(user.clinicId, user.id, 'LOGIN_FAILED', ipAddress, userAgent);
      throw new UnauthorizedException(t('auth.invalidCredentials', lang));
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    });

    if (user.totpEnabled) {
      if (!dto.totpCode) {
        return { mfaRequired: true, email: user.email };
      }

      const isValid = verifySync({ token: dto.totpCode, secret: user.totpSecret! });
      if (!isValid) {
        throw new UnauthorizedException(t('auth.mfaInvalidCode', lang));
      }
    }

    const tokens = await this.generateTokens(user.id, user.email, user.role, user.clinicId);
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    await this.logAudit(user.clinicId, user.id, 'LOGIN', ipAddress, userAgent);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        clinicId: user.clinicId,
        mustChangePassword: user.mustChangePassword,
      },
      ...tokens,
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto, lang?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException(t('user.notFound', lang));

    const oldValid = await bcrypt.compare(dto.oldPassword, user.password);
    if (!oldValid) {
      throw new BadRequestException(t('auth.oldPasswordInvalid', lang));
    }

    this.validatePasswordPolicy(dto.newPassword, lang);

    const samePassword = await bcrypt.compare(dto.newPassword, user.password);
    if (samePassword) {
      throw new BadRequestException(t('auth.passwordSameAsOld', lang));
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword, mustChangePassword: false },
    });

    await this.logAudit(user.clinicId, user.id, 'PASSWORD_CHANGE');

    return { message: t('auth.passwordChanged', lang) };
  }

  async forcePasswordReset(directorId: string, targetUserId: string, newPassword: string, lang?: string) {
    const director = await this.prisma.user.findUnique({ where: { id: directorId } });
    if (!director || director.role !== Role.DIRECTOR) {
      throw new ForbiddenException(t('auth.notDirector', lang));
    }

    this.validatePasswordPolicy(newPassword, lang);

    const targetUser = await this.prisma.user.findUnique({ where: { id: targetUserId } });
    if (!targetUser) {
      throw new BadRequestException(t('user.notFound', lang));
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await this.prisma.user.update({
      where: { id: targetUserId },
      data: { password: hashedPassword, mustChangePassword: true },
    });

    await this.logAudit(director.clinicId, directorId, 'FORCED_RESET');

    return { message: t('auth.forcedReset', lang) };
  }

  async getLoginHistory(clinicId: string, limit?: number) {
    const take = limit || 50;
    return this.prisma.auditLog.findMany({
      where: {
        clinicId,
        action: { in: ['LOGIN', 'LOGIN_FAILED', 'ACCOUNT_LOCKED'] },
      },
      orderBy: { createdAt: 'desc' },
      take,
      include: { user: true },
    });
  }

  async setupTotp(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');

    const secret = generateSecret();
    await this.prisma.user.update({
      where: { id: userId },
      data: { totpSecret: secret },
    });

    const otpauthUrl = generateURI({ issuer: 'ClinicSystem', label: user.email, secret });
    const qrCode = await QRCode.toDataURL(otpauthUrl);

    return { secret, qrCode, otpauthUrl };
  }

  async verifyAndEnableTotp(userId: string, code: string, lang?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.totpSecret) throw new BadRequestException('TOTP not set up');

    const isValid = verifySync({ token: code, secret: user.totpSecret });
    if (!isValid) {
      throw new UnauthorizedException(t('auth.mfaInvalidCode', lang));
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { totpEnabled: true },
    });

    await this.logAudit(user.clinicId, user.id, 'MFA_ENABLED');

    return { message: t('auth.mfaEnabled', lang) };
  }

  async disableTotp(userId: string, password: string, lang?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException(t('user.notFound', lang));

    const passwordValid = await bcrypt.compare(password, user.password);
    if (!passwordValid) {
      throw new UnauthorizedException(t('auth.invalidCredentials', lang));
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { totpSecret: null, totpEnabled: false },
    });

    await this.logAudit(user.clinicId, user.id, 'MFA_DISABLED');

    return { message: t('auth.mfaDisabled', lang) };
  }

  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokenValid = user.refreshToken && await bcrypt.compare(refreshToken, user.refreshToken);
    if (!tokenValid) {
      await this.prisma.user.update({ where: { id: userId }, data: { refreshToken: null } });
      throw new UnauthorizedException('Refresh token reuse detected');
    }

    const tokens = await this.generateTokens(user.id, user.email, user.role, user.clinicId);
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    return tokens;
  }

  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });

    return { message: 'Logged out successfully' };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        clinicId: true,
        lastLogin: true,
        createdAt: true,
        mustChangePassword: true,
        totpEnabled: true,
      },
    });

    if (!user) throw new UnauthorizedException('User not found');
    return user;
  }

  private async generateTokens(userId: string, email: string, role: string, clinicId: string) {
    const payload = { sub: userId, email, role, clinicId };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_SECRET || 'clinic-jwt-secret-change-in-production',
        expiresIn: '15m',
      }),
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_REFRESH_SECRET || 'clinic-refresh-secret-change-in-production',
        expiresIn: '7d',
      }),
    ]);

    return { accessToken, refreshToken };
  }

  private async updateRefreshToken(userId: string, refreshToken: string) {
    const hashedToken = await bcrypt.hash(refreshToken, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: hashedToken },
    });
  }

  private async logAudit(
    clinicId: string,
    userId: string | null,
    action: 'LOGIN' | 'LOGOUT' | 'LOGIN_FAILED' | 'PASSWORD_CHANGE' | 'MFA_ENABLED' | 'MFA_DISABLED' | 'ACCOUNT_LOCKED' | 'FORCED_RESET',
    ipAddress?: string,
    userAgent?: string,
  ) {
    try {
      await this.prisma.auditLog.create({
        data: {
          clinicId,
          userId,
          action,
          entity: 'Auth',
          entityId: userId,
          ipAddress,
          userAgent,
        },
      });
    } catch (err) {
      console.error('Failed to write audit log:', err.message);
    }
  }
}
