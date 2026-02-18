import { IsString, IsOptional, IsDateString } from 'class-validator';

export class CreateVisitDto {
  @IsString()
  patientId: string;

  @IsString()
  @IsOptional()
  admissionId?: string;

  @IsString()
  @IsOptional()
  vitalSigns?: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsString()
  @IsOptional()
  attendingDoc?: string;
}

export class UpdateVisitDto {
  @IsString()
  @IsOptional()
  vitalSigns?: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsString()
  @IsOptional()
  attendingDoc?: string;
}
