import { Body, Controller, Get, Patch, Post, Param, UseGuards } from '@nestjs/common';
import { Role } from '../common/app-enums';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { TriggerSosDto } from './dto/trigger-sos.dto';
import { SosService } from './sos.service';

@Controller('sos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SosController {
  constructor(private sosService: SosService) {}

  @Post('trigger')
  @Roles(Role.STUDENT)
  trigger(@CurrentUser() user: any, @Body() dto: TriggerSosDto) {
    return this.sosService.trigger(user.id, dto.lat, dto.lng, dto.message, dto.floor);
  }

  @Get('active')
  @Roles(Role.TEACHER, Role.SECURITY_GUARD, Role.ADMIN)
  active() {
    return this.sosService.listActive();
  }

  @Get('history')
  history(@CurrentUser() user: any) {
    return this.sosService.historyForUser(user);
  }

  @Patch(':id/respond')
  @Roles(Role.TEACHER, Role.SECURITY_GUARD, Role.ADMIN)
  respond(@Param('id') id: string, @CurrentUser() user: any) {
    return this.sosService.respond(id, user.id);
  }

  @Post(':id/respond')
  @Roles(Role.TEACHER, Role.SECURITY_GUARD, Role.ADMIN)
  respondLegacy(@Param('id') id: string, @CurrentUser() user: any) {
    return this.sosService.respond(id, user.id);
  }

  @Patch(':id/resolve')
  @Roles(Role.TEACHER, Role.SECURITY_GUARD, Role.ADMIN)
  resolve(@Param('id') id: string, @CurrentUser() user: any) {
    return this.sosService.resolve(id, user.id);
  }
}
