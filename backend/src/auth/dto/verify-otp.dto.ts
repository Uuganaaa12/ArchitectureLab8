import { IsString, Matches, IsOptional } from 'class-validator';

export class VerifyOtpDto {
  @IsString()
  @Matches(/^\+?\d{7,15}$/)
  phone: string;

  @IsString()
  @Matches(/^\d{4,8}$/)
  code: string;
}
