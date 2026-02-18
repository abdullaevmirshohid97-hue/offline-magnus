import { IsString, IsOptional, IsDateString, IsEnum } from 'class-validator';
import { AdmissionStatus } from '@prisma/client';

export class CreateAdmissionDto {
  @IsString()
  patientId: string;

  @IsString()
  bedId: string;

  @IsString()
  doctorId: string;

  @IsString()
  @IsOptional()
  diagnosis?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateAdmissionDto {
  @IsEnum(AdmissionStatus)
  @IsOptional()
  status?: AdmissionStatus;

  @IsDateString()
  @IsOptional()
  dischargeDate?: string;

  @IsString()
  @IsOptional()
  diagnosis?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
