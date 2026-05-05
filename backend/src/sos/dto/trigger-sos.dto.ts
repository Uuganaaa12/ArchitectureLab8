import { IsNumber, IsOptional, IsString } from 'class-validator';

export class TriggerSosDto {
  
  @IsNumber()
  lat: number;

  @IsNumber()
  lng: number;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  @IsString()
  floor?: string;
}
