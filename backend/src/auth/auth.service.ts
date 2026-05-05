import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtPayload, sign, verify } from 'jsonwebtoken';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { User } from '@prisma/client';
import { Role } from '../common/app-enums';
import { normalizePhone, roleForPhone } from './registered-users';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService) {}

  private get accessSecret() {
    return process.env.JWT_SECRET || 'dev-access-secret';
  }

  private get refreshSecret() {
    return process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret';
  }

  private accessExpiresIn = '15m' as const;
  private refreshExpiresIn = '7d' as const;

  async getUserById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async upsertUser(phone: string, name?: string, role: Role = Role.STUDENT) {
    const normalizedPhone = normalizePhone(phone);
    const passwordHash = await bcrypt.hash(randomUUID(), 10);
    const registryRole = roleForPhone(normalizedPhone);
    const effectiveRole = registryRole ?? role;
    return this.prisma.user.upsert({
      where: { phone: normalizedPhone },
      update: {
        ...(name ? { name } : {}),
        role: effectiveRole,
      },
      create: {
        phone: normalizedPhone,
        name: name || normalizedPhone,
        role: effectiveRole,
        passwordHash,
      },
    });
  }

  async issueTokens(user: User) {
    const payload = { sub: user.id, phone: user.phone, role: user.role };
    const accessToken = sign(payload, this.accessSecret, { expiresIn: this.accessExpiresIn });
    const refreshToken = sign({ ...payload, typ: 'refresh' }, this.refreshSecret, { expiresIn: this.refreshExpiresIn, jwtid: randomUUID() });
    const tokenHash = await bcrypt.hash(refreshToken, 10);
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    return { accessToken, refreshToken, user: this.safeUser(user) };
  }

  async refresh(refreshToken: string) {
    let payload: any;
    try {
      payload = verify(refreshToken, this.refreshSecret);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokenRecord = await this.prisma.refreshToken.findFirst({
      where: { userId: payload.sub, revoked: false },
      orderBy: { createdAt: 'desc' },
    });
    if (!tokenRecord) throw new UnauthorizedException('Refresh token revoked');

    const matches = await bcrypt.compare(refreshToken, tokenRecord.tokenHash);
    if (!matches) throw new UnauthorizedException('Refresh token mismatch');

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new UnauthorizedException('User not found');

    await this.prisma.refreshToken.update({ where: { id: tokenRecord.id }, data: { revoked: true } });
    return this.issueTokens(user);
  }

  async logout(refreshToken: string) {
    let payload: any;
    try {
      payload = verify(refreshToken, this.refreshSecret);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokenRecords = await this.prisma.refreshToken.findMany({
      where: { userId: payload.sub, revoked: false },
      orderBy: { createdAt: 'desc' },
    });
    for (const tokenRecord of tokenRecords) {
      const matches = await bcrypt.compare(refreshToken, tokenRecord.tokenHash);
      if (matches) {
        await this.prisma.refreshToken.update({ where: { id: tokenRecord.id }, data: { revoked: true } });
        break;
      }
    }
    return { ok: true };
  }

  safeUser(user: User) {
    const { passwordHash, ...safe } = user;
    return safe;
  }

  verifyAccessToken(accessToken: string) {
    return verify(accessToken, this.accessSecret) as JwtPayload & { sub: string; phone: string; role: Role };
  }
}
