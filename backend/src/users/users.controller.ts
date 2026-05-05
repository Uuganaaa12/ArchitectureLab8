import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UpdateLocationDto } from './dto/update-location.dto';
import { UpdateFcmTokenDto } from './dto/update-fcm-token.dto';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private prisma: PrismaService) {}

  @Get('me')
  async me(@CurrentUser() user: any) {
    const current = await this.prisma.user.findUnique({ where: { id: user.id } });
    if (!current) return null;
    const { passwordHash, ...safe } = current;
    return safe;
  }

  @Patch('me/location')
  async updateLocation(@CurrentUser() user: any, @Body() dto: UpdateLocationDto) {
    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLat: dto.lat, lastLng: dto.lng, lastLocationAt: new Date() },
    });
    const { passwordHash, ...safe } = updated;
    return safe;
  }

  @Patch('me/fcm-token')
  async updateFcmToken(@CurrentUser() user: any, @Body() dto: UpdateFcmTokenDto) {
    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: { fcmToken: dto.fcmToken },
    });
    const { passwordHash, ...safe } = updated;
    return safe;
  }
}
