import { IsString, Matches, IsOptional, IsEnum } from 'class-validator';
import { Role } from '../../common/app-enums';

export class RequestOtpDto {
  @IsString()
  @Matches(/^\+?\d{7,15}$/)
  phone: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}
