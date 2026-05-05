import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { Role } from '../common/app-enums';
import { normalizePhone, roleForPhone } from './registered-users';

@Injectable()
export class OtpService {
  constructor(
    private prisma: PrismaService,
    private authService: AuthService,
  ) {}

  private generateCode(length = 6) {
    const digits = '0123456789';
    let code = '';
    for (let i = 0; i < length; i++) code += digits[Math.floor(Math.random() * digits.length)];
    return code;
  }

  async createAndSendOtp(phone: string, name?: string, role: Role = Role.STUDENT) {
    const normalizedPhone = normalizePhone(phone);
    if (!roleForPhone(normalizedPhone)) {
      throw new UnauthorizedException('Энэ дугаар системд бүртгэлгүй байна');
    }
    const user = await this.authService.upsertUser(normalizedPhone, name, role);

    const code = this.generateCode(6);
    const saltRounds = 12;
    const codeHash = await bcrypt.hash(code, saltRounds);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    await this.prisma.otpCode.create({
      data: {
        userId: user.id,
        codeHash,
        expiresAt,
      }
    });

    // For demo: print to console. In production replace with SMS provider.
    console.log(`OTP for ${normalizedPhone}: ${code}`);

    return { ok: true, demoOtp: code, user: this.authService.safeUser(user) };
  }

  async verifyOtp(phone: string, code: string) {
    const user = await this.prisma.user.findUnique({ where: { phone: normalizePhone(phone) } });
    if (!user) throw new UnauthorizedException('User not found');

    if (user.isLocked && user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedException('Account locked');
    }

    const now = new Date();
    const otp = await this.prisma.otpCode.findFirst({ where: { userId: user.id, used: false, expiresAt: { gt: now } }, orderBy: { createdAt: 'desc' } });
    if (!otp) throw new UnauthorizedException('OTP not found or expired');

    const match = await bcrypt.compare(code, otp.codeHash);
    if (!match) {
      const failedAttempts = user.failedAttempts + 1;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedAttempts,
          isLocked: failedAttempts >= 5,
          lockedUntil: failedAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : user.lockedUntil,
        },
      });
      throw new UnauthorizedException('Invalid OTP');
    }

    await this.prisma.otpCode.update({ where: { id: otp.id }, data: { used: true } });
    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedAttempts: 0, isLocked: false, lockedUntil: null },
    });
    return this.authService.issueTokens(user);
  }
}
