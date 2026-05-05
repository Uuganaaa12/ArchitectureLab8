import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { haversineDistanceKm } from './geo.util';
import { NotificationsService } from '../notifications/notifications.service';
import { Role, SosStatus } from '../common/app-enums';

@Injectable()
export class SosService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  async trigger(studentId: string, lat: number, lng: number, message?: string, floor?: string) {
    const student = await this.prisma.user.findUnique({ where: { id: studentId } });
    if (!student) throw new NotFoundException('Student not found');

    const request = await this.prisma.sosRequest.create({
      data: {
        studentId,
        lat,
        lng,
        message,
        floor,
      },
    });

    const responders = await this.prisma.user.findMany({
      where: {
        role: { in: [Role.TEACHER, Role.SECURITY_GUARD, Role.ADMIN] },
        lastLat: { not: null },
        lastLng: { not: null },
      },
    });

    const nearby = responders
      .map((user) => {
        const distance = haversineDistanceKm(lat, lng, user.lastLat ?? 0, user.lastLng ?? 0);
        return { id: user.id, phone: user.phone, distance };
      })
      .filter((candidate) => candidate.distance <= 1)
      .sort((left, right) => left.distance - right.distance)
      .slice(0, 5);

    await this.notifications.notifyTargets(
      nearby,
      'SOS Emergency',
      `SOS ${request.id} at ${lat},${lng}${floor ? ` :: floor ${floor}` : ''}${message ? ` :: ${message}` : ''}`,
    );

    return { request, nearbyTargets: nearby };
  }

  async listActive() {
    return this.prisma.sosRequest.findMany({
      where: { status: { in: [SosStatus.PENDING, SosStatus.RESPONDING] } },
      orderBy: { createdAt: 'desc' },
      include: {
        student: { select: { phone: true, name: true } },
        responder: { select: { phone: true, name: true } },
      },
    });
  }

  async historyForUser(user: { id: string; role: Role }) {
    const include = {
      student: { select: { phone: true, name: true } },
      responder: { select: { phone: true, name: true } },
    };
    if (user.role === Role.ADMIN || user.role === Role.TEACHER || user.role === Role.SECURITY_GUARD) {
      return this.prisma.sosRequest.findMany({ orderBy: { createdAt: 'desc' }, take: 100, include });
    }
    return this.prisma.sosRequest.findMany({ where: { studentId: user.id }, orderBy: { createdAt: 'desc' }, take: 100, include });
  }

  async respond(id: string, responderId: string) {
    const existing = await this.prisma.sosRequest.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('SOS request not found');
    return this.prisma.sosRequest.update({
      where: { id },
      data: { status: SosStatus.RESPONDING, responderId, respondedAt: new Date() },
      include: { responder: true },
    });
  }

  async resolve(id: string, responderId: string) {
    const existing = await this.prisma.sosRequest.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('SOS request not found');
    return this.prisma.sosRequest.update({
      where: { id },
      data: { status: SosStatus.RESOLVED, responderId, resolvedAt: new Date() },
      include: { responder: true },
    });
  }

}
