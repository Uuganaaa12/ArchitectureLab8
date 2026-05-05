import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async log(entry: {
    userId?: string | null;
    action: string;
    entity?: string | null;
    ip?: string | null;
    userAgent?: string | null;
    metadata?: any;
  }) {
    await this.prisma.auditLog.create({
      data: {
        userId: entry.userId ?? null,
        action: entry.action,
        entity: entry.entity ?? null,
        ip: entry.ip ?? null,
        userAgent: entry.userAgent ?? null,
        metadata: JSON.stringify(entry.metadata ?? {}),
      },
    });
  }
}
